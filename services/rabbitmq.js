const amqp = require('amqplib');
const { logger } = require('../utils/logger');

let connection = null;
let channel = null;
const EXCHANGE_NAME = 'synapse';
const ROUTING_KEY = 'message.created';

async function initRabbitMQ() {
  try {
    const rabbitmqUrl = process.env.RABBITMQ_URL || 'amqp://admin:admin@rabbitmq:5672';
    
    connection = await amqp.connect(rabbitmqUrl);
    channel = await connection.createChannel();
    
    // Declare exchange
    await channel.assertExchange(EXCHANGE_NAME, 'topic', {
      durable: true
    });
    
    logger.info('RabbitMQ connection established');
    
    // Handle connection errors
    connection.on('error', (err) => {
      logger.error('RabbitMQ connection error:', err);
    });
    
    connection.on('close', () => {
      logger.warn('RabbitMQ connection closed');
      // Attempt to reconnect
      setTimeout(initRabbitMQ, 5000);
    });
    
    return { connection, channel };
  } catch (error) {
    logger.error('Failed to initialize RabbitMQ:', error);
    // Return null so the app can continue without RabbitMQ
    return null;
  }
}

async function publishMessage(messageData) {
  try {
    if (!channel) {
      logger.warn('RabbitMQ channel not available, skipping message publish');
      return false;
    }
    
    const message = JSON.stringify({
      id: messageData.id,
      message: messageData.message,
      sender_id: messageData.sender_id,
      receiver_id: messageData.receiver_id,
      created_at: messageData.created_at
    });
    
    const published = channel.publish(
      EXCHANGE_NAME,
      ROUTING_KEY,
      Buffer.from(message),
      {
        persistent: true
      }
    );
    
    if (published) {
      logger.debug(`Published message ${messageData.id} to RabbitMQ`);
      return true;
    } else {
      logger.warn(`Failed to publish message ${messageData.id} to RabbitMQ`);
      return false;
    }
  } catch (error) {
    logger.error('Error publishing message to RabbitMQ:', error);
    return false;
  }
}

async function closeRabbitMQ() {
  try {
    if (channel) {
      await channel.close();
      channel = null;
    }
    if (connection) {
      await connection.close();
      connection = null;
    }
    logger.info('RabbitMQ connection closed');
  } catch (error) {
    logger.error('Error closing RabbitMQ connection:', error);
  }
}

module.exports = {
  initRabbitMQ,
  publishMessage,
  closeRabbitMQ
};

