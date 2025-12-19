const axios = require('axios');
const { logger } = require('../utils/logger');

const ATHENA_SERVICE_URL = process.env.ATHENA_SERVICE_URL || 'http://localhost:8000';

const athenaClient = axios.create({
  baseURL: ATHENA_SERVICE_URL,
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json'
  }
});

// Request interceptor for logging
athenaClient.interceptors.request.use(
  (config) => {
    logger.debug(`Athena API Request: ${config.method.toUpperCase()} ${config.url}`);
    return config;
  },
  (error) => {
    logger.error('Athena API Request Error:', error);
    return Promise.reject(error);
  }
);

// Response interceptor for error handling
athenaClient.interceptors.response.use(
  (response) => {
    return response;
  },
  (error) => {
    if (error.response) {
      logger.error(`Athena API Error: ${error.response.status} - ${error.response.statusText}`);
      logger.error('Response data:', error.response.data);
    } else if (error.request) {
      logger.error('Athena API: No response received', error.message);
    } else {
      logger.error('Athena API Request setup error:', error.message);
    }
    return Promise.reject(error);
  }
);

async function getProductivityHealthCheck(weekStart, userId = null) {
  try {
    const params = { week_start: weekStart };
    if (userId) {
      params.user_id = userId;
    }
    
    const response = await athenaClient.get('/api/analytics/productivity-health-check', { params });
    return response.data;
  } catch (error) {
    logger.error('Error fetching productivity health check:', error);
    throw error;
  }
}

async function getCollaborationGraph(weekStart) {
  try {
    const response = await athenaClient.get('/api/analytics/collaboration-graph', {
      params: { week_start: weekStart }
    });
    return response.data;
  } catch (error) {
    logger.error('Error fetching collaboration graph:', error);
    throw error;
  }
}

async function getSentimentTrends(days = 30, userId = null) {
  try {
    const params = { days };
    if (userId) {
      params.user_id = userId;
    }
    
    const response = await athenaClient.get('/api/analytics/sentiment-trends', { params });
    return response.data;
  } catch (error) {
    logger.error('Error fetching sentiment trends:', error);
    throw error;
  }
}

async function getActionItems(status = null, assigneeId = null, limit = 50) {
  try {
    const params = { limit };
    if (status) {
      params.status = status;
    }
    if (assigneeId) {
      params.assignee_id = assigneeId;
    }
    
    const response = await athenaClient.get('/api/analytics/action-items', { params });
    return response.data;
  } catch (error) {
    logger.error('Error fetching action items:', error);
    throw error;
  }
}

async function getDecisions(limit = 50) {
  try {
    const response = await athenaClient.get('/api/analytics/decisions', {
      params: { limit }
    });
    return response.data;
  } catch (error) {
    logger.error('Error fetching decisions:', error);
    throw error;
  }
}

module.exports = {
  getProductivityHealthCheck,
  getCollaborationGraph,
  getSentimentTrends,
  getActionItems,
  getDecisions
};

