require('dotenv').config();
const analyticsDirect = require('../services/analyticsDirect');
const { logger } = require('../utils/logger');

async function testAnalytics() {
  try {
    console.log('Testing Analytics Direct Queries...\n');
    
    // Test productivity health check
    console.log('1. Testing Productivity Health Check...');
    const health = await analyticsDirect.getProductivityHealthCheck();
    console.log('   Users:', health.users?.length || 0);
    if (health.users && health.users.length > 0) {
      console.log('   First user:', {
        name: health.users[0].name,
        productivity: health.users[0].productivity_score,
        engagement: health.users[0].engagement_score,
        burnout: health.users[0].burnout_risk
      });
    }
    
    // Test sentiment trends
    console.log('\n2. Testing Sentiment Trends...');
    const trends = await analyticsDirect.getSentimentTrends(30);
    console.log('   Trend days:', trends.trends?.length || 0);
    if (trends.trends && trends.trends.length > 0) {
      console.log('   First trend:', trends.trends[0]);
    }
    
    // Test action items
    console.log('\n3. Testing Action Items...');
    const actions = await analyticsDirect.getActionItems();
    console.log('   Action items:', actions.action_items?.length || 0);
    if (actions.action_items && actions.action_items.length > 0) {
      console.log('   First action:', actions.action_items[0]);
    }
    
    // Test collaboration graph
    console.log('\n4. Testing Collaboration Graph...');
    const collab = await analyticsDirect.getCollaborationGraph();
    console.log('   Edges:', collab.edges?.length || 0);
    
    // Test decisions
    console.log('\n5. Testing Decisions...');
    const decisions = await analyticsDirect.getDecisions();
    console.log('   Decisions:', decisions.decisions?.length || 0);
    
    console.log('\n✅ All analytics queries working!');
    
  } catch (error) {
    console.error('❌ Error:', error);
  }
  process.exit(0);
}

testAnalytics();

