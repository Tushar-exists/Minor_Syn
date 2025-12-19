require('dotenv').config();
const pool = require('../config/database');
const bcrypt = require('bcryptjs');
const { logger } = require('../utils/logger');

const DEMO_USERS = [
  { name: 'Alex Chen', email: 'alex.chen@synapse.com', password: 'demo123' },
  { name: 'Sarah Johnson', email: 'sarah.j@synapse.com', password: 'demo123' },
  { name: 'Michael Rodriguez', email: 'michael.r@synapse.com', password: 'demo123' },
  { name: 'Emily Davis', email: 'emily.davis@synapse.com', password: 'demo123' },
  { name: 'David Kim', email: 'david.kim@synapse.com', password: 'demo123' },
  { name: 'Lisa Wang', email: 'lisa.wang@synapse.com', password: 'demo123' },
  { name: 'James Wilson', email: 'james.w@synapse.com', password: 'demo123' },
  { name: 'Rachel Brown', email: 'rachel.brown@synapse.com', password: 'demo123' },
];

async function fixDemoUsers() {
  const client = await pool.connect();
  
  try {
    await client.query('BEGIN');
    
    logger.info('🔧 Fixing demo users...');
    
    for (const demoUser of DEMO_USERS) {
      // Check if user exists
      const existingUser = await client.query(
        'SELECT id, name, email FROM users WHERE email = $1',
        [demoUser.email]
      );
      
      const passwordHash = await bcrypt.hash(demoUser.password, 10);
      
      if (existingUser.rows.length > 0) {
        // User exists - update password to ensure it's correct
        await client.query(
          'UPDATE users SET password_hash = $1, name = $2 WHERE email = $3',
          [passwordHash, demoUser.name, demoUser.email]
        );
        logger.info(`✅ Updated user: ${demoUser.name} (${demoUser.email})`);
      } else {
        // User doesn't exist - create it
        const result = await client.query(
          `INSERT INTO users (name, email, password_hash) 
           VALUES ($1, $2, $3) 
           RETURNING id, name, email`,
          [demoUser.name, demoUser.email, passwordHash]
        );
        logger.info(`✅ Created user: ${demoUser.name} (${demoUser.email})`);
      }
    }
    
    // Verify users exist
    const allUsers = await client.query(
      "SELECT id, name, email FROM users WHERE email LIKE '%@synapse.com' ORDER BY name"
    );
    
    logger.info(`\n📊 Total demo users in database: ${allUsers.rows.length}`);
    for (const user of allUsers.rows) {
      logger.info(`   - ${user.name} (${user.email})`);
    }
    
    await client.query('COMMIT');
    logger.info('\n✅ Demo users fixed successfully!');
    logger.info('\n📝 Login credentials:');
    logger.info('   Email: alex.chen@synapse.com');
    logger.info('   Password: demo123');
    
  } catch (error) {
    await client.query('ROLLBACK');
    logger.error('❌ Error fixing demo users:', error);
    throw error;
  } finally {
    client.release();
  }
}

// Run if called directly
if (require.main === module) {
  fixDemoUsers()
    .then(() => {
      logger.info('🎉 Done!');
      process.exit(0);
    })
    .catch((error) => {
      logger.error('💥 Failed:', error);
      process.exit(1);
    });
}

module.exports = { fixDemoUsers };

