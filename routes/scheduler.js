const express = require('express');
const router = express.Router();
const authMiddleware = require('../middleware/auth');
const { logError } = require('../utils/logger');
const { getAuthUrl, handleCallback } = require('../services/calendarAuth');
const { parseSchedulingIntent } = require('../services/intentParser');
const { findFreeSlots, createCalendarEvent } = require('../services/calendarService');
const User = require('../models/User');

// Calendar OAuth endpoints
router.get('/calendar/auth', authMiddleware, (req, res) => {
  try {
    const userId = req.user.id;
    const authUrl = getAuthUrl(userId);
    res.json({ authUrl });
  } catch (error) {
    logError(error, { context: 'GET /scheduler/calendar/auth' });
    res.status(500).json({ error: 'Failed to generate auth URL' });
  }
});

router.get('/calendar/callback', async (req, res) => {
  try {
    const { code, state } = req.query;
    
    if (!code || !state) {
      return res.status(400).json({ error: 'Missing code or state parameter' });
    }
    
    const userId = parseInt(state);
    if (isNaN(userId)) {
      return res.status(400).json({ error: 'Invalid user ID in state parameter' });
    }
    
    await handleCallback(code, userId);
    // Redirect to frontend with success message
    const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:3001';
    res.redirect(`${frontendUrl}/scheduler?calendar=connected`);
  } catch (error) {
    logError(error, { context: 'GET /scheduler/calendar/callback' });
    const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:3001';
    res.redirect(`${frontendUrl}/scheduler?calendar=error&message=${encodeURIComponent(error.message)}`);
  }
});

// Natural language scheduling
router.post('/book', authMiddleware, async (req, res) => {
  try {
    const { request } = req.body;
    const userId = req.user.id;
    
    if (!request || typeof request !== 'string') {
      return res.status(400).json({ error: 'Scheduling request is required' });
    }
    
    // Parse intent
    let intent;
    try {
      intent = await parseSchedulingIntent(request);
    } catch (parseError) {
      logError(parseError, { context: 'POST /scheduler/book', userId, request });
      return res.status(500).json({ 
        error: parseError.message || 'Failed to parse scheduling request',
        details: process.env.NODE_ENV === 'development' ? parseError.stack : undefined
      });
    }
    
    // Find participant user IDs
    const participantIds = [];
    for (const participant of intent.participants || []) {
      // Try to find user by name, email, or ID
      let user = null;
      // Try by email first
      if (participant.includes('@')) {
        user = await User.findByEmail(participant);
      }
      // Try by name if not found
      if (!user) {
        user = await User.findByName(participant);
      }
      // Try by ID if it's a number
      if (!user && !isNaN(parseInt(participant))) {
        user = await User.findById(parseInt(participant));
      }
      if (user) {
        participantIds.push(user.id);
      }
    }
    
    // Include current user
    if (!participantIds.includes(userId)) {
      participantIds.push(userId);
    }
    
    if (participantIds.length < 2) {
      return res.status(400).json({ 
        error: 'Could not find participants. Please use registered user names or emails.' 
      });
    }
    
    // Find free slots
    const date = intent.date || new Date().toISOString().split('T')[0];
    const freeSlots = await findFreeSlots(participantIds, date, intent.duration || 30);
    
    if (freeSlots.length === 0) {
      return res.status(404).json({ 
        error: 'No free slots found for the requested time. Try a different date.',
        suggestions: []
      });
    }
    
    res.json({
      intent,
      participants: participantIds,
      freeSlots: freeSlots.map(slot => ({
        start: slot.start.toISOString(),
        end: slot.end.toISOString(),
        duration: slot.duration
      })),
      suggestions: freeSlots.slice(0, 3).map(slot => ({
        start: slot.start.toISOString(),
        end: slot.end.toISOString(),
        duration: slot.duration
      }))
    });
  } catch (error) {
    logError(error, { context: 'POST /scheduler/book' });
    res.status(500).json({ error: error.message || 'Failed to process scheduling request' });
  }
});

router.post('/confirm', authMiddleware, async (req, res) => {
  try {
    const { startDateTime, endDateTime, title, description, attendees } = req.body;
    const userId = req.user.id;
    
    if (!startDateTime || !endDateTime || !title) {
      return res.status(400).json({ 
        error: 'startDateTime, endDateTime, and title are required' 
      });
    }
    
    // Convert attendee IDs to emails
    const attendeeEmails = [];
    if (attendees && Array.isArray(attendees)) {
      for (const attendeeId of attendees) {
        const user = await User.findById(attendeeId);
        if (user && user.email) {
          attendeeEmails.push({ email: user.email });
        }
      }
    }
    
    const event = await createCalendarEvent(userId, {
      title,
      description,
      startDateTime,
      endDateTime,
      attendees: attendeeEmails,
      timeZone: 'UTC'
    });
    
    res.json({
      success: true,
      event: {
        id: event.id,
        htmlLink: event.htmlLink,
        start: event.start.dateTime,
        end: event.end.dateTime,
        summary: event.summary
      }
    });
  } catch (error) {
    logError(error, { context: 'POST /scheduler/confirm' });
    res.status(500).json({ error: error.message || 'Failed to create calendar event' });
  }
});

router.get('/availability', authMiddleware, async (req, res) => {
  try {
    const { date, userIds, duration } = req.query;
    const currentUserId = req.user.id;
    
    if (!date) {
      return res.status(400).json({ error: 'Date parameter is required (YYYY-MM-DD)' });
    }
    
    const participantIds = userIds 
      ? userIds.split(',').map(id => parseInt(id))
      : [currentUserId];
    
    if (!participantIds.includes(currentUserId)) {
      participantIds.push(currentUserId);
    }
    
    const freeSlots = await findFreeSlots(
      participantIds, 
      date, 
      duration ? parseInt(duration) : 30
    );
    
    res.json({
      date,
      participants: participantIds,
      freeSlots: freeSlots.map(slot => ({
        start: slot.start.toISOString(),
        end: slot.end.toISOString(),
        duration: slot.duration
      }))
    });
  } catch (error) {
    logError(error, { context: 'GET /scheduler/availability' });
    res.status(500).json({ error: error.message || 'Failed to check availability' });
  }
});

module.exports = router;

