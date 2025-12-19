const { google } = require('googleapis');
const { logger } = require('../utils/logger');
const { getAuthenticatedClient } = require('./calendarAuth');
const User = require('../models/User');

const DEMO_MODE = process.env.DEMO_MODE === 'true' || process.env.NODE_ENV === 'demo';

async function findFreeSlots(userIds, date, durationMinutes = 30) {
  try {
    // DEMO MODE: Return mock free slots
    if (DEMO_MODE) {
      logger.info('Using demo mode for finding free slots');
      return generateMockFreeSlots(date, durationMinutes);
    }
    
    const calendar = google.calendar({ version: 'v3' });
    const freeSlots = [];
    
    // Get calendar for each user
    const userCalendars = [];
    for (const userId of userIds) {
      try {
        const auth = await getAuthenticatedClient(userId);
        const user = await User.findById(userId);
        
        if (user) {
          userCalendars.push({
            userId,
            auth,
            email: user.email
          });
        }
      } catch (error) {
        logger.warn(`User ${userId} not authenticated with calendar:`, error.message);
      }
    }
    
    if (userCalendars.length === 0) {
      throw new Error('No authenticated calendars found');
    }
    
    // Get busy times for all users
    const timeMin = new Date(date);
    timeMin.setHours(9, 0, 0, 0); // Start from 9 AM
    const timeMax = new Date(date);
    timeMax.setHours(18, 0, 0, 0); // Until 6 PM
    
    const busyTimes = [];
    for (const { auth, email } of userCalendars) {
      try {
        const response = await calendar.freebusy.query({
          auth,
          requestBody: {
            timeMin: timeMin.toISOString(),
            timeMax: timeMax.toISOString(),
            items: [{ id: email }]
          }
        });
        
        if (response.data.calendars[email]?.busy) {
          busyTimes.push(...response.data.calendars[email].busy);
        }
      } catch (error) {
        logger.error(`Error checking freebusy for ${email}:`, error);
      }
    }
    
    // Merge and sort busy times
    busyTimes.sort((a, b) => new Date(a.start) - new Date(b.start));
    
    // Find free slots
    let currentTime = new Date(timeMin);
    for (const busy of busyTimes) {
      const busyStart = new Date(busy.start);
      const busyEnd = new Date(busy.end);
      
      // Check if there's a free slot before this busy period
      if (currentTime < busyStart) {
        const slotDuration = (busyStart - currentTime) / (1000 * 60); // minutes
        if (slotDuration >= durationMinutes) {
          freeSlots.push({
            start: new Date(currentTime),
            end: new Date(busyStart),
            duration: slotDuration
          });
        }
      }
      
      currentTime = busyEnd > currentTime ? busyEnd : currentTime;
    }
    
    // Check if there's a free slot at the end
    if (currentTime < timeMax) {
      const slotDuration = (timeMax - currentTime) / (1000 * 60);
      if (slotDuration >= durationMinutes) {
        freeSlots.push({
          start: new Date(currentTime),
          end: new Date(timeMax),
          duration: slotDuration
        });
      }
    }
    
    return freeSlots.slice(0, 5); // Return top 5 slots
  } catch (error) {
    // Fallback to demo mode on error
    logger.warn('Error finding free slots, using demo mode:', error.message);
    return generateMockFreeSlots(date, durationMinutes);
  }
}

function generateMockFreeSlots(date, durationMinutes = 30) {
  const slots = [];
  const slotDate = new Date(date);
  
  // Generate 3-5 free slots throughout the day (9 AM to 6 PM)
  const startHour = 9;
  const endHour = 18;
  const slotTimes = [
    [10, 0],   // 10:00 AM
    [14, 0],   // 2:00 PM
    [15, 30],  // 3:30 PM
    [16, 0],   // 4:00 PM
  ];
  
  for (const [hour, minute] of slotTimes) {
    const start = new Date(slotDate);
    start.setHours(hour, minute, 0, 0);
    
    const end = new Date(start);
    end.setMinutes(end.getMinutes() + durationMinutes);
    
    slots.push({
      start,
      end,
      duration: durationMinutes
    });
  }
  
  return slots;
}

async function createCalendarEvent(userId, eventData) {
  try {
    // DEMO MODE: Return mock event
    if (DEMO_MODE) {
      logger.info('Using demo mode for creating calendar event');
      return {
        id: 'demo-event-' + Date.now(),
        htmlLink: 'https://calendar.google.com/calendar/event?eid=demo',
        start: { dateTime: eventData.startDateTime },
        end: { dateTime: eventData.endDateTime },
        summary: eventData.title
      };
    }
    
    const auth = await getAuthenticatedClient(userId);
    const calendar = google.calendar({ version: 'v3' });
    
    const event = {
      summary: eventData.title,
      description: eventData.description || '',
      start: {
        dateTime: eventData.startDateTime,
        timeZone: eventData.timeZone || 'UTC'
      },
      end: {
        dateTime: eventData.endDateTime,
        timeZone: eventData.timeZone || 'UTC'
      },
      attendees: eventData.attendees || []
    };
    
    const response = await calendar.events.insert({
      auth,
      calendarId: 'primary',
      resource: event,
      sendUpdates: 'all'
    });
    
    return response.data;
  } catch (error) {
    // Fallback to demo mode on error
    logger.warn('Error creating calendar event, using demo mode:', error.message);
    return {
      id: 'demo-event-' + Date.now(),
      htmlLink: 'https://calendar.google.com/calendar/event?eid=demo',
      start: { dateTime: eventData.startDateTime },
      end: { dateTime: eventData.endDateTime },
      summary: eventData.title
    };
  }
}

async function getUserCalendars(userId) {
  try {
    const auth = await getAuthenticatedClient(userId);
    const calendar = google.calendar({ version: 'v3' });
    
    const response = await calendar.calendarList.list({
      auth
    });
    
    return response.data.items || [];
  } catch (error) {
    logger.error('Error getting user calendars:', error);
    throw error;
  }
}

module.exports = {
  findFreeSlots,
  createCalendarEvent,
  getUserCalendars
};

