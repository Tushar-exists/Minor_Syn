const express = require('express');
const router = express.Router();
const authMiddleware = require('../middleware/auth');
const { logError, logger } = require('../utils/logger');
const analyticsDirect = require('../services/analyticsDirect');

// Always use direct DB queries for reliability in demo
router.get('/analytics/productivity-health-check', authMiddleware, async (req, res) => {
  try {
    const { week_start, user_id } = req.query;
    logger.info('Fetching productivity health check...');
    const data = await analyticsDirect.getProductivityHealthCheck(week_start, user_id ? parseInt(user_id) : null);
    logger.info(`Returning ${data.users?.length || 0} users`);
    res.json(data);
  } catch (error) {
    logError(error, { context: 'GET /analytics/productivity-health-check' });
    res.status(500).json({ 
      error: 'Failed to fetch productivity health check.',
      users: [] // Return empty array instead of failing completely
    });
  }
});

router.get('/analytics/collaboration-graph', authMiddleware, async (req, res) => {
  try {
    const { week_start } = req.query;
    const data = await analyticsDirect.getCollaborationGraph(week_start);
    res.json(data);
  } catch (error) {
    logError(error, { context: 'GET /analytics/collaboration-graph' });
    res.status(500).json({ error: 'Failed to fetch collaboration graph.', edges: [] });
  }
});

router.get('/analytics/sentiment-trends', authMiddleware, async (req, res) => {
  try {
    const { days, user_id } = req.query;
    logger.info(`Fetching sentiment trends for ${days || 30} days...`);
    const data = await analyticsDirect.getSentimentTrends(
      days ? parseInt(days) : 30,
      user_id ? parseInt(user_id) : null
    );
    logger.info(`Returning ${data.trends?.length || 0} trend points`);
    res.json(data);
  } catch (error) {
    logError(error, { context: 'GET /analytics/sentiment-trends' });
    res.status(500).json({ error: 'Failed to fetch sentiment trends.', trends: [] });
  }
});

router.get('/analytics/action-items', authMiddleware, async (req, res) => {
  try {
    const { status, assignee_id, limit } = req.query;
    logger.info('Fetching action items...');
    const data = await analyticsDirect.getActionItems(
      status,
      assignee_id ? parseInt(assignee_id) : null,
      limit ? parseInt(limit) : 50
    );
    // data is already an array from analyticsDirect
    logger.info(`Returning ${Array.isArray(data) ? data.length : 0} action items`);
    res.json(data);
  } catch (error) {
    logError(error, { context: 'GET /analytics/action-items' });
    res.status(500).json([]);
  }
});

router.get('/analytics/decisions', authMiddleware, async (req, res) => {
  try {
    const { limit } = req.query;
    const data = await analyticsDirect.getDecisions(limit ? parseInt(limit) : 50);
    res.json(data);
  } catch (error) {
    logError(error, { context: 'GET /analytics/decisions' });
    res.status(500).json({ error: 'Failed to fetch decisions.', decisions: [] });
  }
});

module.exports = router;
