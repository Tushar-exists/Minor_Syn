require('dotenv').config();
const pool = require('../config/database');
const { publishMessage } = require('../services/rabbitmq');
const { logger } = require('../utils/logger');

/**
 * This script triggers Athena analysis for all existing messages
 * by publishing them to RabbitMQ. This populates sentiment_analyses,
 * action_items, and decisions tables for the demo.
 */
async function triggerAthenaAnalysis() {
  try {
    logger.info('🔄 Fetching all messages for Athena analysis...');
    
    const result = await pool.query(`
      SELECT id, sender_id, receiver_id, message, created_at
      FROM messages
      ORDER BY created_at ASC
    `);
    
    logger.info(`📨 Found ${result.rows.length} messages to process`);
    
    let processed = 0;
    let failed = 0;
    
    for (const message of result.rows) {
      try {
        const published = await publishMessage({
          id: message.id,
          sender_id: message.sender_id,
          receiver_id: message.receiver_id,
          message: message.message,
          created_at: message.created_at
        });
        
        if (published) {
          processed++;
          if (processed % 10 === 0) {
            logger.info(`✅ Processed ${processed}/${result.rows.length} messages...`);
          }
        } else {
          failed++;
          logger.warn(`⚠️ Failed to publish message ${message.id}`);
        }
        
        // Small delay to avoid overwhelming RabbitMQ
        await new Promise(resolve => setTimeout(resolve, 100));
      } catch (error) {
        failed++;
        logger.error(`❌ Error processing message ${message.id}:`, error.message);
      }
    }
    
    logger.info(`✅ Analysis trigger complete!`);
    logger.info(`📊 Processed: ${processed}, Failed: ${failed}`);
    logger.info(`💡 Make sure Athena service is running to process these messages`);
    
  } catch (error) {
    logger.error('❌ Error triggering Athena analysis:', error);
    throw error;
  }
}

if (require.main === module) {
  triggerAthenaAnalysis()
    .then(() => {
      logger.info('🎉 Done!');
      process.exit(0);
    })
    .catch((error) => {
      logger.error('💥 Failed:', error);
      process.exit(1);
    });
}

module.exports = { triggerAthenaAnalysis };

