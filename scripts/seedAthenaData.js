require('dotenv').config();
const pool = require('../config/database');
const { logger } = require('../utils/logger');

/**
 * Directly seed Athena analytics data without needing RabbitMQ/API
 * This ensures dashboard has data for presentation
 */
async function seedAthenaData() {
  // Don't use transaction - process individually to avoid rollback issues
  logger.info('📊 Seeding Athena analytics data...');
  
  try {
    
    // Get all demo users
    const usersResult = await pool.query(
      "SELECT id, name, email FROM users WHERE email LIKE '%@synapse.com' ORDER BY id"
    );
    const users = usersResult.rows;
    
    if (users.length === 0) {
      logger.warn('No demo users found. Run seedDemoData first!');
      return;
    }
    
    logger.info(`Found ${users.length} demo users`);
    
    // Get all messages
    const messagesResult = await pool.query(`
      SELECT m.id, m.sender_id, m.receiver_id, m.message, m.created_at,
             u1.name as sender_name, u2.name as receiver_name
      FROM messages m
      JOIN users u1 ON m.sender_id = u1.id
      JOIN users u2 ON m.receiver_id = u2.id
      WHERE u1.email LIKE '%@synapse.com' OR u2.email LIKE '%@synapse.com'
      ORDER BY m.created_at ASC
    `);
    
    const messages = messagesResult.rows;
    logger.info(`Found ${messages.length} messages to analyze`);
    
    // Simple sentiment analysis (no API needed)
    function analyzeSentiment(text) {
      const lower = text.toLowerCase();
      let score = 0;
      let emotion = 'neutral';
      
      // Positive indicators
      const positiveWords = ['great', 'excellent', 'good', 'awesome', 'thanks', 'perfect', 'happy', 'excited', 'congrats', 'fantastic'];
      const negativeWords = ['bad', 'terrible', 'frustrated', 'overwhelmed', 'stressed', 'worried', 'concerned', 'struggling', 'failed', 'problem'];
      
      positiveWords.forEach(word => {
        if (lower.includes(word)) score += 0.2;
      });
      negativeWords.forEach(word => {
        if (lower.includes(word)) score -= 0.3;
      });
      
      // Clamp score between -1 and 1
      score = Math.max(-1, Math.min(1, score));
      
      if (score > 0.3) emotion = 'positive';
      else if (score < -0.3) emotion = 'negative';
      
      return { score, emotion, confidence: 0.7 };
    }
    
    // Extract action items (simple pattern matching)
    function extractActionItems(text, senderId, receiverId) {
      const items = [];
      const lower = text.toLowerCase();
      
      const patterns = [
        /(?:will|need to|should|i'll|we'll)\s+([^.!?]+)/gi,
        /(?:let's|let me)\s+([^.!?]+)/gi,
        /(?:can you|could you)\s+([^.!?]+)/gi,
      ];
      
      patterns.forEach(pattern => {
        const matches = text.matchAll(pattern);
        for (const match of matches) {
          if (match[1] && match[1].length > 10) {
            items.push({
              text: match[1].trim(),
              assignee_id: receiverId || senderId
            });
          }
        }
      });
      
      return items.slice(0, 2); // Max 2 per message
    }
    
    // Extract decisions (simple pattern matching)
    function extractDecisions(text) {
      const decisions = [];
      const lower = text.toLowerCase();
      
      if (lower.includes('decide') || lower.includes('decided') || 
          lower.includes('agreed') || lower.includes('agreement') ||
          lower.includes('chose') || lower.includes('selected')) {
        // Extract the sentence
        const sentences = text.match(/[^.!?]+[.!?]+/g) || [];
        sentences.forEach(sentence => {
          const lowerSentence = sentence.toLowerCase();
          if (lowerSentence.includes('decide') || lowerSentence.includes('decided') ||
              lowerSentence.includes('agreed') || lowerSentence.includes('chose')) {
            decisions.push(sentence.trim());
          }
        });
      }
      
      return decisions.slice(0, 1); // Max 1 per message
    }
    
    // Process each message
    let sentimentCount = 0;
    let actionItemCount = 0;
    let decisionCount = 0;
    
    for (const message of messages) {
      // Always re-analyze (or skip if exists and we want fresh data)
      // For now, let's delete and recreate to ensure fresh data
      try {
        await pool.query('DELETE FROM sentiment_analyses WHERE message_id = $1', [message.id]);
        await pool.query('DELETE FROM action_items WHERE message_id = $1', [message.id]);
        await pool.query('DELETE FROM decisions WHERE message_id = $1', [message.id]);
      } catch (e) {
        // Ignore delete errors
      }
      
      // Analyze sentiment
      const sentiment = analyzeSentiment(message.message);
      try {
        await pool.query(`
          INSERT INTO sentiment_analyses (message_id, sentiment_score, emotion, confidence)
          VALUES ($1, $2, $3, $4)
          ON CONFLICT DO NOTHING
        `, [message.id, sentiment.score, sentiment.emotion, sentiment.confidence]);
        sentimentCount++;
      } catch (e) {
        logger.warn(`Failed to insert sentiment for message ${message.id}: ${e.message}`);
        // Continue with next message
      }
      
      // Extract action items
      const actionItems = extractActionItems(message.message, message.sender_id, message.receiver_id);
      for (const item of actionItems) {
        try {
          await pool.query(`
            INSERT INTO action_items (message_id, extracted_text, assignee_id, status)
            VALUES ($1, $2, $3, 'pending')
            ON CONFLICT DO NOTHING
          `, [message.id, item.text, item.assignee_id]);
          actionItemCount++;
        } catch (e) {
          // Ignore individual item errors
        }
      }
      
      // Extract decisions
      const decisions = extractDecisions(message.message);
      for (const decision of decisions) {
        try {
          await pool.query(`
            INSERT INTO decisions (message_id, decision_text, participants)
            VALUES ($1, $2, ARRAY[$3, $4]::integer[])
            ON CONFLICT DO NOTHING
          `, [message.id, decision, message.sender_id, message.receiver_id]);
          decisionCount++;
        } catch (e) {
          // Ignore individual decision errors
        }
      }
    }
    
    // Create team metrics (weekly aggregation)
    const weekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
    const today = new Date();
    
    for (const user of users) {
      // Get user's sentiment scores for the week
      const sentimentResult = await pool.query(`
        SELECT AVG(sentiment_score) as avg_sentiment, COUNT(*) as msg_count
        FROM sentiment_analyses sa
        JOIN messages m ON sa.message_id = m.id
        WHERE (m.sender_id = $1 OR m.receiver_id = $1)
          AND m.created_at >= $2
      `, [user.id, weekAgo]);
      
      const avgSentiment = parseFloat(sentimentResult.rows[0]?.avg_sentiment || 0);
      const msgCount = parseInt(sentimentResult.rows[0]?.msg_count || 0);
      
      // Calculate metrics
      const productivityScore = Math.min(100, Math.max(0, 50 + (avgSentiment * 30) + (msgCount * 2)));
      const engagementScore = Math.min(100, Math.max(0, 60 + (msgCount * 3)));
      // Convert burnout risk to numeric (0-100 scale)
      const burnoutRiskNumeric = avgSentiment < -0.3 ? 80 : avgSentiment < 0 ? 50 : 20;
      
      try {
        await pool.query(`
          INSERT INTO team_metrics (user_id, week_start, productivity_score, engagement_score, burnout_risk)
          VALUES ($1, $2, $3, $4, $5)
          ON CONFLICT (user_id, week_start) DO UPDATE
          SET productivity_score = EXCLUDED.productivity_score,
              engagement_score = EXCLUDED.engagement_score,
              burnout_risk = EXCLUDED.burnout_risk
        `, [user.id, weekAgo, productivityScore, engagementScore, burnoutRiskNumeric]);
      } catch (e) {
        // Ignore errors
      }
    }
    
    // Create collaboration graph
    for (let i = 0; i < users.length; i++) {
      for (let j = i + 1; j < users.length; j++) {
        const user1 = users[i];
        const user2 = users[j];
        
        const interactionResult = await pool.query(`
          SELECT COUNT(*) as count, MAX(created_at) as last_interaction
          FROM messages
          WHERE ((sender_id = $1 AND receiver_id = $2) OR (sender_id = $2 AND receiver_id = $1))
            AND created_at >= $3
        `, [user1.id, user2.id, weekAgo]);
        
        const count = parseInt(interactionResult.rows[0]?.count || 0);
        if (count > 0) {
          try {
            await pool.query(`
              INSERT INTO collaboration_graphs (user1_id, user2_id, interaction_count, last_interaction, week_start)
              VALUES ($1, $2, $3, $4, $5)
              ON CONFLICT (user1_id, user2_id, week_start) DO UPDATE
              SET interaction_count = EXCLUDED.interaction_count,
                  last_interaction = EXCLUDED.last_interaction
            `, [user1.id, user2.id, count, interactionResult.rows[0].last_interaction, weekAgo]);
          } catch (e) {
            // Ignore errors
          }
        }
      }
    }
    
    logger.info('✅ Athena data seeding completed!');
    logger.info(`   - Sentiment analyses: ${sentimentCount}`);
    logger.info(`   - Action items: ${actionItemCount}`);
    logger.info(`   - Decisions: ${decisionCount}`);
    logger.info(`   - Team metrics: ${users.length} users`);
    
  } catch (error) {
    logger.error('❌ Error seeding Athena data:', error);
    throw error;
  } finally {
    // No client to release - using pool directly
  }
}

if (require.main === module) {
  seedAthenaData()
    .then(() => {
      logger.info('🎉 Athena seeding complete!');
      process.exit(0);
    })
    .catch((error) => {
      logger.error('💥 Athena seeding failed:', error);
      process.exit(1);
    });
}

module.exports = { seedAthenaData };

