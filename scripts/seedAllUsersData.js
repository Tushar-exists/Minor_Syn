require('dotenv').config();
const pool = require('../config/database');
const { logger } = require('../utils/logger');

/**
 * Ensure ALL demo users have proper analytics data
 * This creates team_metrics for each user so dashboard shows data for any user
 */
async function seedAllUsersData() {
  logger.info('📊 Creating analytics data for all demo users...');
  
  try {
    // Get all demo users
    const usersResult = await pool.query(
      "SELECT id, name, email FROM users WHERE email LIKE '%@synapse.com' ORDER BY id"
    );
    const users = usersResult.rows;
    
    if (users.length === 0) {
      logger.warn('No demo users found!');
      return;
    }
    
    logger.info(`Found ${users.length} demo users`);
    
    const weekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
    const twoWeeksAgo = new Date(Date.now() - 14 * 24 * 60 * 60 * 1000);
    
    // User-specific productivity profiles (varied data)
    const userProfiles = {
      'alex.chen@synapse.com': { productivity: 85, engagement: 90, burnout: 15, sentiment: 0.6 },
      'sarah.j@synapse.com': { productivity: 78, engagement: 85, burnout: 25, sentiment: 0.4 },
      'michael.r@synapse.com': { productivity: 72, engagement: 70, burnout: 45, sentiment: -0.2 },
      'emily.davis@synapse.com': { productivity: 88, engagement: 92, burnout: 10, sentiment: 0.7 },
      'david.kim@synapse.com': { productivity: 82, engagement: 88, burnout: 20, sentiment: 0.5 },
      'lisa.wang@synapse.com': { productivity: 90, engagement: 95, burnout: 8, sentiment: 0.8 },
      'james.w@synapse.com': { productivity: 75, engagement: 78, burnout: 35, sentiment: 0.1 },
      'rachel.brown@synapse.com': { productivity: 80, engagement: 82, burnout: 28, sentiment: 0.3 },
    };
    
    for (const user of users) {
      const profile = userProfiles[user.email] || {
        productivity: 75 + Math.floor(Math.random() * 20),
        engagement: 70 + Math.floor(Math.random() * 25),
        burnout: 10 + Math.floor(Math.random() * 40),
        sentiment: (Math.random() * 1.6 - 0.4).toFixed(2)
      };
      
      // Insert team metrics for this week
      try {
        await pool.query(`
          INSERT INTO team_metrics (user_id, week_start, productivity_score, engagement_score, burnout_risk)
          VALUES ($1, $2, $3, $4, $5)
          ON CONFLICT (user_id, week_start) DO UPDATE
          SET productivity_score = EXCLUDED.productivity_score,
              engagement_score = EXCLUDED.engagement_score,
              burnout_risk = EXCLUDED.burnout_risk
        `, [user.id, weekAgo, profile.productivity, profile.engagement, profile.burnout]);
        
        // Also insert for 2 weeks ago (for trends)
        await pool.query(`
          INSERT INTO team_metrics (user_id, week_start, productivity_score, engagement_score, burnout_risk)
          VALUES ($1, $2, $3, $4, $5)
          ON CONFLICT (user_id, week_start) DO UPDATE
          SET productivity_score = EXCLUDED.productivity_score,
              engagement_score = EXCLUDED.engagement_score,
              burnout_risk = EXCLUDED.burnout_risk
        `, [user.id, twoWeeksAgo, profile.productivity - 5, profile.engagement - 3, profile.burnout + 5]);
        
        logger.info(`✅ ${user.name}: Prod=${profile.productivity}%, Eng=${profile.engagement}%, Burnout=${profile.burnout}%`);
      } catch (e) {
        logger.warn(`Failed to insert metrics for ${user.name}: ${e.message}`);
      }
    }
    
    // Create sentiment data for past 30 days
    logger.info('Creating sentiment trends for past 30 days...');
    
    for (let dayOffset = 30; dayOffset >= 0; dayOffset--) {
      const date = new Date();
      date.setDate(date.getDate() - dayOffset);
      date.setHours(12, 0, 0, 0);
      
      // Get messages from that day and create sentiment
      const messagesResult = await pool.query(`
        SELECT m.id FROM messages m
        WHERE DATE(m.created_at) = DATE($1)
          AND NOT EXISTS (SELECT 1 FROM sentiment_analyses WHERE message_id = m.id)
        LIMIT 20
      `, [date]);
      
      for (const msg of messagesResult.rows) {
        const sentiment = (Math.random() * 1.4 - 0.3).toFixed(2); // -0.3 to 1.1, slightly positive bias
        const emotions = ['positive', 'neutral', 'negative'];
        const emotion = sentiment > 0.3 ? 'positive' : sentiment < -0.3 ? 'negative' : 'neutral';
        
        try {
          await pool.query(`
            INSERT INTO sentiment_analyses (message_id, sentiment_score, emotion, confidence, analyzed_at)
            VALUES ($1, $2, $3, 0.85, $4)
            ON CONFLICT DO NOTHING
          `, [msg.id, sentiment, emotion, date]);
        } catch (e) {
          // Ignore
        }
      }
    }
    
    logger.info('✅ All users now have analytics data!');
    logger.info('');
    logger.info('📋 User Summary:');
    for (const user of users) {
      const profile = userProfiles[user.email];
      if (profile) {
        logger.info(`   ${user.name} (${user.email})`);
        logger.info(`      Productivity: ${profile.productivity}% | Engagement: ${profile.engagement}% | Burnout: ${profile.burnout}%`);
      }
    }
    
  } catch (error) {
    logger.error('Error seeding all users data:', error);
    throw error;
  }
}

if (require.main === module) {
  seedAllUsersData()
    .then(() => {
      logger.info('🎉 All users data seeded!');
      process.exit(0);
    })
    .catch((error) => {
      logger.error('💥 Seeding failed:', error);
      process.exit(1);
    });
}

module.exports = { seedAllUsersData };

