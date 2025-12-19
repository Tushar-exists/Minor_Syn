require('dotenv').config();
const pool = require('../config/database');
const { logger } = require('../utils/logger');

async function fixDatabaseSchema() {
  const client = await pool.connect();
  
  try {
    logger.info('🔧 Fixing database schema...');
    
    // Add decisions column if it doesn't exist
    await client.query(`
      DO $$ 
      BEGIN
          IF NOT EXISTS (
              SELECT 1 FROM information_schema.columns 
              WHERE table_name = 'meeting_summaries' AND column_name = 'decisions'
          ) THEN
              ALTER TABLE meeting_summaries ADD COLUMN decisions JSONB;
              RAISE NOTICE 'Added decisions column to meeting_summaries';
          ELSE
              RAISE NOTICE 'decisions column already exists';
          END IF;
      END $$;
    `);
    
    logger.info('✅ Database schema fixed!');
    
  } catch (error) {
    logger.error('❌ Error fixing schema:', error);
    throw error;
  } finally {
    client.release();
  }
}

if (require.main === module) {
  fixDatabaseSchema()
    .then(() => {
      logger.info('🎉 Done!');
      process.exit(0);
    })
    .catch((error) => {
      logger.error('💥 Failed:', error);
      process.exit(1);
    });
}

module.exports = { fixDatabaseSchema };

