const express = require('express');
const router = express.Router();
const authMiddleware = require('../middleware/auth');
const { logError } = require('../utils/logger');
const { summarizeMeeting } = require('../services/meetingSummarizer');
const { sendMeetingSummaryEmail } = require('../services/emailService');
const MeetingSummary = require('../models/MeetingSummary');
const User = require('../models/User');

router.post('/meetings/summarize', authMiddleware, async (req, res) => {
  try {
    const { transcript, participants, meetingDate, sendEmail } = req.body;
    const userId = req.user.id;
    
    if (!transcript || typeof transcript !== 'string' || transcript.trim().length === 0) {
      return res.status(400).json({ error: 'Transcript is required and cannot be empty' });
    }
    
    // Generate summary
    let summaryData;
    try {
      summaryData = await summarizeMeeting(transcript);
    } catch (summaryError) {
      logError(summaryError, { context: 'POST /meetings/summarize', userId });
      return res.status(500).json({ 
        error: summaryError.message || 'Failed to summarize meeting',
        details: process.env.NODE_ENV === 'development' ? summaryError.stack : undefined
      });
    }
    
    // Convert participant IDs to integers
    const participantIds = participants && Array.isArray(participants)
      ? participants.map(id => parseInt(id))
      : [userId];
    
    // Ensure current user is included
    if (!participantIds.includes(userId)) {
      participantIds.push(userId);
    }
    
    // Store summary
    const meetingSummary = await MeetingSummary.create({
      transcript: transcript.trim(),
      summary: summaryData.summary,
      actionItems: summaryData.actionItems || [],
      decisions: summaryData.decisions || [],
      participants: participantIds,
      meetingDate: meetingDate ? new Date(meetingDate) : new Date(),
      createdBy: userId
    });
    
    // Send email if requested
    if (sendEmail === true) {
      try {
        // Get participant emails
        const participantEmails = [];
        for (const participantId of participantIds) {
          const user = await User.findById(participantId);
          if (user && user.email) {
            participantEmails.push(user.email);
          }
        }
        
        if (participantEmails.length > 0) {
          await sendMeetingSummaryEmail(meetingSummary.id, participantEmails);
        }
      } catch (emailError) {
        logError(emailError, { context: 'Sending meeting summary email' });
        // Don't fail the request if email fails
      }
    }
    
    res.status(201).json({
      id: meetingSummary.id,
      summary: meetingSummary.summary,
      decisions: meetingSummary.decisions || summaryData.decisions || [],
      actionItems: meetingSummary.action_items,
      participants: participantIds,
      meetingDate: meetingSummary.meeting_date,
      createdAt: meetingSummary.created_at
    });
  } catch (error) {
    logError(error, { context: 'POST /meetings/summarize' });
    res.status(500).json({ error: error.message || 'Failed to summarize meeting' });
  }
});

router.get('/meetings/:id/summary', authMiddleware, async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;
    
    const meetingSummary = await MeetingSummary.findById(id);
    
    if (!meetingSummary) {
      return res.status(404).json({ error: 'Meeting summary not found' });
    }
    
    // Check if user has access (creator or participant)
    if (meetingSummary.created_by !== userId && 
        !meetingSummary.participants.includes(userId)) {
      return res.status(403).json({ error: 'Access denied' });
    }
    
    res.json({
      id: meetingSummary.id,
      summary: meetingSummary.summary,
      decisions: meetingSummary.decisions || [],
      actionItems: meetingSummary.action_items,
      participants: meetingSummary.participants,
      meetingDate: meetingSummary.meeting_date,
      createdAt: meetingSummary.created_at
    });
  } catch (error) {
    logError(error, { context: 'GET /meetings/:id/summary' });
    res.status(500).json({ error: 'Failed to retrieve meeting summary' });
  }
});

router.get('/meetings', authMiddleware, async (req, res) => {
  try {
    const userId = req.user.id;
    const limit = parseInt(req.query.limit) || 50;
    
    const summaries = await MeetingSummary.findByUserId(userId, limit);
    
    res.json(summaries.map(s => ({
      id: s.id,
      summary: s.summary,
      decisions: s.decisions || [],
      actionItems: s.action_items,
      participants: s.participants,
      meetingDate: s.meeting_date,
      createdAt: s.created_at
    })));
  } catch (error) {
    logError(error, { context: 'GET /meetings' });
    res.status(500).json({ error: 'Failed to retrieve meeting summaries' });
  }
});

module.exports = router;

