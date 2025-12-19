require('dotenv').config();
const { seedDemoData } = require('./seedDemoData');
const { seedAthenaData } = require('./seedAthenaData');
const { seedAllUsersData } = require('./seedAllUsersData');
const { fixDemoUsers } = require('./fixDemoUsers');
const { fixDatabaseSchema } = require('./fixDatabaseSchema');
const { logger } = require('../utils/logger');

/**
 * Complete demo setup for presentation
 * - Creates users
 * - Seeds conversations
 * - Populates Athena analytics
 */
async function fullDemoSetup() {
  try {
    logger.info('🚀 Starting complete demo setup for presentation...\n');
    
    // Step 0: Fix database schema
    logger.info('🔧 Step 0/4: Fixing database schema...');
    await fixDatabaseSchema();
    logger.info('✅ Schema fixed\n');
    
    // Step 1: Fix/Create demo users
    logger.info('📝 Step 1/4: Setting up demo users...');
    await fixDemoUsers();
    logger.info('✅ Demo users ready\n');
    
    // Step 2: Seed conversations and messages
    logger.info('💬 Step 2/4: Seeding conversations...');
    await seedDemoData();
    logger.info('✅ Conversations seeded\n');
    
    // Step 3: Populate Athena analytics (no API needed)
    logger.info('📊 Step 3/5: Populating Athena analytics...');
    await seedAthenaData();
    logger.info('✅ Athena analytics ready\n');
    
    // Step 4: Ensure all users have varied analytics data
    logger.info('👥 Step 4/5: Creating varied data for all users...');
    await seedAllUsersData();
    logger.info('✅ All users have analytics data\n');
    
    logger.info('🎉 Step 5/5: All done!\n');
    
    logger.info('========================================');
    logger.info('🎉 DEMO SETUP COMPLETE!');
    logger.info('========================================');
    logger.info('');
    logger.info('Demo Login:');
    logger.info('  Email: alex.chen@synapse.com');
    logger.info('  Password: demo123');
    logger.info('');
    logger.info('Features ready:');
    logger.info('  ✅ All demo users created');
    logger.info('  ✅ Conversations seeded');
    logger.info('  ✅ Athena analytics populated');
    logger.info('  ✅ Scheduler works (with demo mode)');
    logger.info('  ✅ Meeting summarizer works (with demo mode)');
    logger.info('');
    logger.info('Ready for presentation! 🎤');
    
  } catch (error) {
    logger.error('❌ Demo setup failed:', error);
    process.exit(1);
  }
}

if (require.main === module) {
  fullDemoSetup();
}

module.exports = { fullDemoSetup };

