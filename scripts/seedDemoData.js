require('dotenv').config();
const pool = require('../config/database');
const bcrypt = require('bcryptjs');
const { generateEmbedding } = require('../services/embeddingService');
const { logger } = require('../utils/logger');

const toPgVector = (arr) => {
  if (!arr || !Array.isArray(arr)) return null;
  return `[${arr.join(',')}]`;
};

// Realistic demo conversations with varied topics, sentiment, and actionable items
const DEMO_CONVERSATIONS = [
  {
    users: [
      { name: 'Alex Chen', email: 'alex.chen@synapse.com' },
      { name: 'Sarah Johnson', email: 'sarah.j@synapse.com' }
    ],
    messages: [
      {
        sender: 'Alex Chen',
        text: 'Hey Sarah! I wanted to discuss the Q4 project timeline. Can we schedule a meeting this week?',
        sentiment: 0.3
      },
      {
        sender: 'Sarah Johnson',
        text: 'Absolutely! I have some concerns about the current deadline though. Do you think we can push it back by a week?',
        sentiment: -0.2
      },
      {
        sender: 'Alex Chen',
        text: 'That makes sense. Let me check with the team and get back to you. Can you prepare a brief summary of the blockers you\'re facing?',
        sentiment: 0.4
      },
      {
        sender: 'Sarah Johnson',
        text: 'Sure thing! I\'ll have that ready by tomorrow afternoon. Also, we need to decide on the tech stack - should we go with React or Vue?',
        sentiment: 0.1
      },
      {
        sender: 'Alex Chen',
        text: 'Great question! Let\'s discuss this in our meeting. I\'m leaning towards React for better team familiarity.',
        sentiment: 0.5
      },
      {
        sender: 'Sarah Johnson',
        text: 'Sounds good! I\'ll book a meeting room for Thursday at 2 PM. Does that work for you?',
        sentiment: 0.6
      },
      {
        sender: 'Alex Chen',
        text: 'Perfect! See you then. Don\'t forget to bring the API documentation.',
        sentiment: 0.4
      }
    ]
  },
  {
    users: [
      { name: 'Michael Rodriguez', email: 'michael.r@synapse.com' },
      { name: 'Emily Davis', email: 'emily.davis@synapse.com' }
    ],
    messages: [
      {
        sender: 'Michael Rodriguez',
        text: 'Emily, I\'m feeling really overwhelmed with the current workload. The client keeps changing requirements and I\'m struggling to keep up.',
        sentiment: -0.7
      },
      {
        sender: 'Emily Davis',
        text: 'I totally understand, Michael. That sounds really stressful. Have you talked to the project manager about this?',
        sentiment: -0.3
      },
      {
        sender: 'Michael Rodriguez',
        text: 'Not yet, but I think I should. Maybe we can redistribute some tasks? I\'m working 12-hour days and it\'s not sustainable.',
        sentiment: -0.6
      },
      {
        sender: 'Emily Davis',
        text: 'Absolutely, let\'s schedule a team meeting to discuss workload distribution. Your wellbeing is important.',
        sentiment: 0.2
      },
      {
        sender: 'Michael Rodriguez',
        text: 'Thanks Emily, I appreciate that. Can we set this up for next Monday morning?',
        sentiment: 0.1
      },
      {
        sender: 'Emily Davis',
        text: 'Done! I\'ll send out calendar invites. In the meantime, try to take some breaks. You\'ve been doing amazing work.',
        sentiment: 0.5
      }
    ]
  },
  {
    users: [
      { name: 'David Kim', email: 'david.kim@synapse.com' },
      { name: 'Lisa Wang', email: 'lisa.wang@synapse.com' }
    ],
    messages: [
      {
        sender: 'David Kim',
        text: 'Lisa, great job on the presentation yesterday! The stakeholders were really impressed.',
        sentiment: 0.8
      },
      {
        sender: 'Lisa Wang',
        text: 'Thank you! It was a team effort. I\'m excited about moving forward with the new feature.',
        sentiment: 0.7
      },
      {
        sender: 'David Kim',
        text: 'Me too! I think we should start implementing the authentication module next week. Can you take the lead on that?',
        sentiment: 0.6
      },
      {
        sender: 'Lisa Wang',
        text: 'Absolutely! I\'ll create a task breakdown and share it with the team by Friday.',
        sentiment: 0.7
      },
      {
        sender: 'David Kim',
        text: 'Perfect! Also, we decided to use JWT tokens instead of sessions. Make sure to update the architecture doc.',
        sentiment: 0.4
      },
      {
        sender: 'Lisa Wang',
        text: 'Will do! I\'ll update the docs and send you a review link.',
        sentiment: 0.5
      }
    ]
  },
  {
    users: [
      { name: 'James Wilson', email: 'james.w@synapse.com' },
      { name: 'Rachel Brown', email: 'rachel.brown@synapse.com' }
    ],
    messages: [
      {
        sender: 'James Wilson',
        text: 'Rachel, I need your help with the database migration. The production deployment is failing.',
        sentiment: -0.4
      },
      {
        sender: 'Rachel Brown',
        text: 'Oh no! What error are you seeing? Send me the logs and I\'ll take a look right away.',
        sentiment: -0.2
      },
      {
        sender: 'James Wilson',
        text: 'It\'s a foreign key constraint issue. I think we need to update the migration script.',
        sentiment: -0.3
      },
      {
        sender: 'Rachel Brown',
        text: 'Got it. Let me review the migration file and fix it. I\'ll have a patch ready in an hour.',
        sentiment: 0.2
      },
      {
        sender: 'James Wilson',
        text: 'Thanks Rachel! You\'re a lifesaver. Once this is fixed, we can proceed with the release.',
        sentiment: 0.5
      },
      {
        sender: 'Rachel Brown',
        text: 'No problem! I\'ll also add some tests to prevent this from happening again.',
        sentiment: 0.4
      }
    ]
  },
  {
    users: [
      { name: 'Alex Chen', email: 'alex.chen@synapse.com' },
      { name: 'Michael Rodriguez', email: 'michael.r@synapse.com' }
    ],
    messages: [
      {
        sender: 'Alex Chen',
        text: 'Michael, how\'s the API integration going? Need any help?',
        sentiment: 0.3
      },
      {
        sender: 'Michael Rodriguez',
        text: 'It\'s going well! I\'m almost done. Just need to handle error cases and write some tests.',
        sentiment: 0.5
      },
      {
        sender: 'Alex Chen',
        text: 'Great! Once you\'re done, we should do a code review. Can you create a PR by end of day?',
        sentiment: 0.4
      },
      {
        sender: 'Michael Rodriguez',
        text: 'Sure! I\'ll tag you in the PR. Also, we decided to use GraphQL instead of REST for the new endpoints.',
        sentiment: 0.3
      },
      {
        sender: 'Alex Chen',
        text: 'Interesting choice! Let\'s discuss the reasoning in our next team meeting.',
        sentiment: 0.2
      }
    ]
  },
  {
    users: [
      { name: 'Sarah Johnson', email: 'sarah.j@synapse.com' },
      { name: 'Emily Davis', email: 'emily.davis@synapse.com' }
    ],
    messages: [
      {
        sender: 'Sarah Johnson',
        text: 'Emily, I\'m so frustrated with the client feedback. They keep asking for changes after we\'ve already implemented features.',
        sentiment: -0.8
      },
      {
        sender: 'Emily Davis',
        text: 'I hear you, Sarah. That\'s really frustrating. Have we set up a proper change request process?',
        sentiment: -0.4
      },
      {
        sender: 'Sarah Johnson',
        text: 'Not yet, but we definitely should. This is affecting our timeline and team morale.',
        sentiment: -0.6
      },
      {
        sender: 'Emily Davis',
        text: 'Let\'s schedule a meeting with the project manager to establish a formal change management process.',
        sentiment: -0.2
      },
      {
        sender: 'Sarah Johnson',
        text: 'Good idea. Can you set that up for next week? I\'ll prepare a document outlining the issues.',
        sentiment: 0.1
      },
      {
        sender: 'Emily Davis',
        text: 'Absolutely! I\'ll send calendar invites and we can discuss this properly.',
        sentiment: 0.3
      }
    ]
  },
  {
    users: [
      { name: 'David Kim', email: 'david.kim@synapse.com' },
      { name: 'Alex Chen', email: 'alex.chen@synapse.com' }
    ],
    messages: [
      {
        sender: 'David Kim',
        text: 'Alex, congratulations on the successful launch! The metrics look fantastic.',
        sentiment: 0.9
      },
      {
        sender: 'Alex Chen',
        text: 'Thanks David! It was a great team effort. Everyone worked really hard on this.',
        sentiment: 0.8
      },
      {
        sender: 'David Kim',
        text: 'Absolutely! I think we should celebrate. How about a team lunch next Friday?',
        sentiment: 0.7
      },
      {
        sender: 'Alex Chen',
        text: 'That sounds great! I\'ll coordinate with everyone and book a restaurant.',
        sentiment: 0.8
      },
      {
        sender: 'David Kim',
        text: 'Perfect! Also, we decided to allocate more resources to the next phase. You\'ll have two more developers.',
        sentiment: 0.6
      },
      {
        sender: 'Alex Chen',
        text: 'Excellent! That will help us move faster. I\'ll prepare an onboarding plan for them.',
        sentiment: 0.7
      }
    ]
  },
  {
    users: [
      { name: 'Lisa Wang', email: 'lisa.wang@synapse.com' },
      { name: 'Rachel Brown', email: 'rachel.brown@synapse.com' }
    ],
    messages: [
      {
        sender: 'Lisa Wang',
        text: 'Rachel, I need your expertise on the performance optimization. The app is running slow.',
        sentiment: -0.3
      },
      {
        sender: 'Rachel Brown',
        text: 'Sure! Have you checked the database queries? That\'s usually the bottleneck.',
        sentiment: 0.1
      },
      {
        sender: 'Lisa Wang',
        text: 'Yes, I think we need to add indexes. Can you help me identify which queries need optimization?',
        sentiment: 0.0
      },
      {
        sender: 'Rachel Brown',
        text: 'Of course! Let\'s schedule a pair programming session tomorrow afternoon.',
        sentiment: 0.4
      },
      {
        sender: 'Lisa Wang',
        text: 'Perfect! I\'ll send you the slow query logs beforehand.',
        sentiment: 0.5
      },
      {
        sender: 'Rachel Brown',
        text: 'Great! Also, we decided to implement caching. That should help significantly.',
        sentiment: 0.6
      }
    ]
  }
];

// Meeting summaries for scheduler demo
const DEMO_MEETING_SUMMARIES = [
  {
    transcript: `Team Meeting - Q4 Planning
    Alex: Alright everyone, let's start. We need to finalize the Q4 roadmap.
    Sarah: I think we should prioritize the authentication module first.
    David: Agreed, but we also need to consider the API integration.
    Emily: What about the frontend redesign? That's been on the backlog.
    Alex: Let's decide: authentication first, then API, then frontend.
    Sarah: Sounds good. I'll take ownership of the authentication module.
    David: I'll handle the API integration.
    Emily: I'll start planning the frontend redesign.
    Alex: Perfect! Let's reconvene next week to check progress.`,
    summary: 'The team discussed Q4 priorities and decided on the order: authentication module, API integration, then frontend redesign. Sarah will lead authentication, David will handle API, and Emily will plan the frontend.',
    decisions: [
      'Prioritize authentication module first',
      'Follow with API integration',
      'Then frontend redesign',
      'Reconvene next week for progress check'
    ],
    actionItems: [
      { text: 'Sarah to take ownership of authentication module', assignee: 'Sarah Johnson' },
      { text: 'David to handle API integration', assignee: 'David Kim' },
      { text: 'Emily to start planning frontend redesign', assignee: 'Emily Davis' }
    ],
    participants: [1, 2, 3, 4],
    meetingDate: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000) // 2 days ago
  },
  {
    transcript: `Sprint Retrospective
    Michael: I think we did well this sprint, but we need better communication.
    Rachel: Agreed. Maybe we should have daily standups?
    James: That could help. Also, I noticed we're not tracking our tasks well.
    Lisa: True. Let's start using the project management tool properly.
    Michael: Good idea. I'll set up the board and add all tasks.
    Rachel: I'll create templates for common tasks.
    James: Perfect! This should improve our workflow significantly.`,
    summary: 'The team reflected on the sprint and identified communication and task tracking as areas for improvement. They decided to implement daily standups and better use of the project management tool.',
    decisions: [
      'Implement daily standups',
      'Better utilize project management tool',
      'Create task templates'
    ],
    actionItems: [
      { text: 'Michael to set up project board and add all tasks', assignee: 'Michael Rodriguez' },
      { text: 'Rachel to create templates for common tasks', assignee: 'Rachel Brown' }
    ],
    participants: [5, 6, 7, 8],
    meetingDate: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000) // 5 days ago
  }
];

async function seedDemoData() {
  const client = await pool.connect();
  
  try {
    await client.query('BEGIN');
    
    logger.info('🌱 Starting demo data seeding...');
    
    // Create demo users
    const users = {};
    const userIds = [];
    
    for (const conv of DEMO_CONVERSATIONS) {
      for (const user of conv.users) {
        if (!users[user.email]) {
          // Check if user exists
          const existingUser = await client.query(
            'SELECT id FROM users WHERE email = $1',
            [user.email]
          );
          
          if (existingUser.rows.length === 0) {
            // Create new user
            const passwordHash = await bcrypt.hash('demo123', 10);
            const result = await client.query(
              `INSERT INTO users (name, email, password_hash) 
               VALUES ($1, $2, $3) 
               RETURNING id, name, email`,
              [user.name, user.email, passwordHash]
            );
            users[user.email] = result.rows[0];
            userIds.push(result.rows[0].id);
            logger.info(`✅ Created user: ${user.name}`);
          } else {
            // User exists - ensure password is correct and name is updated
            const passwordHash = await bcrypt.hash('demo123', 10);
            await client.query(
              `UPDATE users SET password_hash = $1, name = $2 WHERE email = $3`,
              [passwordHash, user.name, user.email]
            );
            users[user.email] = existingUser.rows[0];
            if (!userIds.includes(existingUser.rows[0].id)) {
              userIds.push(existingUser.rows[0].id);
            }
            logger.info(`✅ Updated user password: ${user.name}`);
          }
        }
      }
    }
    
    logger.info(`📊 Created/found ${Object.keys(users).length} users`);
    
    // Clear existing demo messages (optional - keeps users but refreshes conversations)
    logger.info('🧹 Cleaning up existing demo messages...');
    await client.query(`
      DELETE FROM messages 
      WHERE sender_id IN (SELECT id FROM users WHERE email LIKE '%@synapse.com')
         OR receiver_id IN (SELECT id FROM users WHERE email LIKE '%@synapse.com')
    `);
    
    // Get max message ID to avoid conflicts
    const maxIdResult = await client.query('SELECT COALESCE(MAX(id), 0) as max_id FROM messages');
    let messageId = parseInt(maxIdResult.rows[0].max_id) + 1;
    
    // Create conversations with timestamps spread over the last 2 weeks
    const baseDate = Date.now() - (14 * 24 * 60 * 60 * 1000); // 14 days ago
    
    for (let i = 0; i < DEMO_CONVERSATIONS.length; i++) {
      const conv = DEMO_CONVERSATIONS[i];
      const user1 = users[conv.users[0].email];
      const user2 = users[conv.users[1].email];
      
      if (!user1 || !user2) {
        logger.warn(`Skipping conversation ${i}: users not found`);
        continue;
      }
      
      // Spread messages over time
      const daysAgo = 14 - (i * 2); // Distribute over 2 weeks
      const startTime = baseDate + (daysAgo * 24 * 60 * 60 * 1000);
      
      for (let j = 0; j < conv.messages.length; j++) {
        const msg = conv.messages[j];
        const sender = msg.sender === conv.users[0].name ? user1 : user2;
        const receiver = sender.id === user1.id ? user2 : user1;
        
        // Generate embedding (with retry logic, but allow null for demo)
        let embedding = null;
        let retries = 2; // Reduced retries for faster seeding
        while (retries > 0 && !embedding) {
          try {
            embedding = await generateEmbedding(msg.text);
            if (!embedding) {
              retries--;
              await new Promise(resolve => setTimeout(resolve, 500));
            }
          } catch (error) {
            retries--;
            if (retries > 0) {
              logger.warn(`Retrying embedding for message ${messageId}... (${retries} retries left)`);
              await new Promise(resolve => setTimeout(resolve, 1000));
            } else {
              logger.warn(`Failed to generate embedding for message ${messageId}: ${error.message} - continuing without embedding`);
              // Continue without embedding - messages will still be created
              embedding = null;
            }
          }
        }
        
        // If still no embedding after retries, create message without it
        // This allows demo data to be seeded even if embedding service fails
        
        // Timestamp: spread messages over the conversation day
        const messageTime = new Date(startTime + (j * 30 * 60 * 1000)); // 30 min apart
        
        await client.query(
          `INSERT INTO messages (id, sender_id, receiver_id, message, embedding, created_at)
           VALUES ($1, $2, $3, $4, $5, $6)`,
          [
            messageId,
            sender.id,
            receiver.id,
            msg.text,
            toPgVector(embedding),
            messageTime
          ]
        );
        
        messageId++;
        
        // Small delay to avoid rate limits
        if (j < conv.messages.length - 1) {
          await new Promise(resolve => setTimeout(resolve, 200));
        }
      }
      
      logger.info(`✅ Created conversation between ${user1.name} and ${user2.name} (${conv.messages.length} messages)`);
    }
    
    // Create meeting summaries
    for (const meeting of DEMO_MEETING_SUMMARIES) {
      const createdBy = userIds[0]; // First user creates the meeting
      
      await client.query(
        `INSERT INTO meeting_summaries (transcript, summary, action_items, decisions, participants, meeting_date, created_by)
         VALUES ($1, $2, $3, $4, $5, $6, $7)`,
        [
          meeting.transcript,
          meeting.summary,
          JSON.stringify(meeting.actionItems),
          JSON.stringify(meeting.decisions),
          meeting.participants,
          meeting.meetingDate,
          createdBy
        ]
      );
      
      logger.info(`✅ Created meeting summary: ${meeting.summary.substring(0, 50)}...`);
    }
    
    // Trigger Athena analysis by publishing messages to RabbitMQ (if available)
    // This will populate sentiment_analyses, action_items, and decisions tables
    logger.info('📡 Note: Run Athena service to process messages for analytics');
    
    await client.query('COMMIT');
    logger.info('✅ Demo data seeding completed successfully!');
    logger.info(`📈 Created ${messageId - 1} messages across ${DEMO_CONVERSATIONS.length} conversations`);
    logger.info(`📝 Created ${DEMO_MEETING_SUMMARIES.length} meeting summaries`);
    
  } catch (error) {
    await client.query('ROLLBACK');
    logger.error('❌ Error seeding demo data:', error);
    throw error;
  } finally {
    client.release();
  }
}

// Run if called directly
if (require.main === module) {
  seedDemoData()
    .then(() => {
      logger.info('🎉 Seeding complete!');
      process.exit(0);
    })
    .catch((error) => {
      logger.error('💥 Seeding failed:', error);
      process.exit(1);
    });
}

module.exports = { seedDemoData };

