const { google } = require('googleapis');
const CalendarToken = require('../models/CalendarToken');
const { logger } = require('../utils/logger');

const oauth2Client = new google.auth.OAuth2(
  process.env.GOOGLE_CLIENT_ID,
  process.env.GOOGLE_CLIENT_SECRET,
  process.env.GOOGLE_REDIRECT_URI || 'http://localhost:3000/api/scheduler/calendar/callback'
);

function getAuthUrl(userId) {
  const scopes = [
    'https://www.googleapis.com/auth/calendar',
    'https://www.googleapis.com/auth/calendar.events'
  ];
  
  const url = oauth2Client.generateAuthUrl({
    access_type: 'offline',
    scope: scopes,
    state: userId.toString(), // Pass user ID in state
    prompt: 'consent' // Force consent to get refresh token
  });
  
  return url;
}

async function handleCallback(code, userId) {
  try {
    const { tokens } = await oauth2Client.getToken(code);
    
    const expiresAt = tokens.expiry_date 
      ? new Date(tokens.expiry_date)
      : new Date(Date.now() + 3600 * 1000); // Default 1 hour
    
    await CalendarToken.createOrUpdate(
      userId,
      tokens.access_token,
      tokens.refresh_token,
      expiresAt
    );
    
    return { success: true };
  } catch (error) {
    logger.error('Error handling calendar callback:', error);
    throw error;
  }
}

async function getAuthenticatedClient(userId) {
  try {
    const tokenData = await CalendarToken.findByUserId(userId);
    
    if (!tokenData) {
      throw new Error('User not authenticated with Google Calendar');
    }
    
    // Check if token is expired and refresh if needed
    if (tokenData.expires_at && new Date(tokenData.expires_at) <= new Date()) {
      if (!tokenData.refresh_token) {
        throw new Error('Token expired and no refresh token available');
      }
      
      oauth2Client.setCredentials({
        refresh_token: tokenData.refresh_token
      });
      
      const { credentials } = await oauth2Client.refreshAccessToken();
      
      // Update token in database
      const expiresAt = credentials.expiry_date 
        ? new Date(credentials.expiry_date)
        : new Date(Date.now() + 3600 * 1000);
      
      await CalendarToken.createOrUpdate(
        userId,
        credentials.access_token,
        tokenData.refresh_token,
        expiresAt
      );
      
      oauth2Client.setCredentials(credentials);
    } else {
      oauth2Client.setCredentials({
        access_token: tokenData.access_token,
        refresh_token: tokenData.refresh_token
      });
    }
    
    return oauth2Client;
  } catch (error) {
    logger.error('Error getting authenticated client:', error);
    throw error;
  }
}

async function revokeAccess(userId) {
  try {
    const tokenData = await CalendarToken.findByUserId(userId);
    if (tokenData) {
      oauth2Client.setCredentials({
        access_token: tokenData.access_token
      });
      await oauth2Client.revokeCredentials();
      await CalendarToken.deleteByUserId(userId);
    }
    return { success: true };
  } catch (error) {
    logger.error('Error revoking calendar access:', error);
    throw error;
  }
}

module.exports = {
  getAuthUrl,
  handleCallback,
  getAuthenticatedClient,
  revokeAccess
};

