require('dotenv').config();

const http = require('http');
const path = require('path');

const express = require('express');
const socketIo = require('socket.io');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const jwt = require('jsonwebtoken');

const { validateAndNormalizeEnv } = require('./utils/validateEnv');
const { logger, logConnectionChange, logError, getMetrics } = require('./utils/logger');
const pool = require('./config/database');
const { initDatabase } = require('./utils/dbInit');
const authRoutes = require('./routes/auth');
const messageRoutes = require('./routes/messages');
const analyticsRoutes = require('./routes/analytics');
const schedulerRoutes = require('./routes/scheduler');
const meetingsRoutes = require('./routes/meetings');
const User = require('./models/User');
const { initRabbitMQ, closeRabbitMQ } = require('./services/rabbitmq');

validateAndNormalizeEnv();

const app = express();
const server = http.createServer(app);
const PORT = process.env.PORT || 3000;
const FRONTEND_URL = process.env.FRONTEND_URL || 'http://localhost:3001';

const io = socketIo(server, {
  cors: {
    origin: [FRONTEND_URL, 'http://localhost:3000', 'http://localhost:3001'],
    methods: ["GET", "POST"],
    credentials: true
  }
});

const connectedUsers = new Map();

app.set('io', io);
app.set('connectedUsers', connectedUsers);
app.use(helmet({
  crossOriginResourcePolicy: { policy: "cross-origin" }
}));
app.use(cors({ 
  origin: [FRONTEND_URL, 'http://localhost:3000', 'http://localhost:3001'],
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 100,
  message: 'Too many requests from this IP, please try again later.'
});
app.use('/api/', apiLimiter);

app.use(express.static(path.join(__dirname, 'public')));

app.use('/api/auth', authRoutes);
app.use('/api', messageRoutes);
app.use('/api', analyticsRoutes);
app.use('/api/scheduler', schedulerRoutes);
app.use('/api', meetingsRoutes);

app.get('/health', async (req, res) => {
  try {
    await pool.query('SELECT 1');
    res.status(200).json({ status: 'OK', db: 'connected' });
  } catch (error) {
    res.status(503).json({ status: 'UNAVAILABLE', db: 'unreachable' });
  }
});

app.get('/metrics', (req, res) => {
  res.json(getMetrics());
});

io.on('connection', (socket) => {
  logger.info(`User connected with socket ID: ${socket.id}`);

  socket.on('authenticate', async (token) => {
    try {
      if (!token) return socket.emit('auth_error', { message: 'Authentication token not provided.' });

      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      const user = await User.findById(decoded.userId);
      
      if (user) {
        socket.userId = user.id;
        socket.userName = user.name;
        connectedUsers.set(user.id, socket.id);
        
        logConnectionChange('connect', user.id);
        socket.emit('authenticated', { userId: user.id, userName: user.name });
        socket.broadcast.emit('user_online', { userId: user.id, userName: user.name });
      } else {
         socket.emit('auth_error', { message: 'User not found.' });
      }
    } catch (error) {
      logError(error, { socketId: socket.id, event: 'authenticate' });
      socket.emit('auth_error', { message: 'Authentication failed. Invalid token.' });
    }
  });

  socket.on('typing', (data) => {
    const recipientSocketId = connectedUsers.get(data.userId || data.receiverId);
    if (recipientSocketId) {
      io.to(recipientSocketId).emit('user_typing', { senderId: socket.userId });
    }
  });

  socket.on('stop_typing', (data) => {
    const recipientSocketId = connectedUsers.get(data.userId || data.receiverId);
    if (recipientSocketId) {
      io.to(recipientSocketId).emit('user_stop_typing', { senderId: socket.userId });
    }
  });

  socket.on('disconnect', () => {
    if (socket.userId) {
      connectedUsers.delete(socket.userId);
      logConnectionChange('disconnect', socket.userId);
      socket.broadcast.emit('user_offline', { userId: socket.userId, userName: socket.userName });
    }
    logger.info(`User disconnected: ${socket.id}`);
  });
});

app.use('/api/*', (req, res) => {
  res.status(404).json({ error: 'API route not found' });
});

app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.use((err, req, res, next) => {
  logError(err, { url: req.originalUrl, method: req.method });
  res.status(500).json({ 
    error: 'Internal Server Error',
    message: process.env.NODE_ENV === 'development' ? err.message : undefined
  });
});

const startServer = async () => {
  try {
    logger.info('Initializing database...');
    await initDatabase(pool);

    // Initialize RabbitMQ connection
    try {
      await initRabbitMQ();
    } catch (rmqError) {
      logger.warn('RabbitMQ initialization failed, continuing without it:', rmqError.message);
    }

    server.listen(PORT, () => {
      logger.info(`🚀 Chat server running on port ${PORT}`);
      logger.info(`📊 Health check: http://localhost:${PORT}/health`);
      logger.info(`📈 Metrics: http://localhost:${PORT}/metrics`);
    });
  } catch (error) {
    logError(error, { context: 'Server Startup' });
    process.exit(1);
  }
};

const gracefulShutdown = async (signal) => {
  logger.info(`${signal} received, shutting down gracefully.`);
  server.close(async () => {
    logger.info('HTTP server closed.');
    await closeRabbitMQ();
    pool.end(() => {
      logger.info('Database pool closed.');
      process.exit(0);
    });
  });
};

process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
process.on('SIGINT', () => gracefulShutdown('SIGINT'));

startServer();

