const { GoogleGenerativeAI } = require('@google/generative-ai');
const { logger } = require('../utils/logger');

const genAI = process.env.GEMINI_API_KEY 
  ? new GoogleGenerativeAI(process.env.GEMINI_API_KEY)
  : null;

const SCHEDULING_PROMPT = `You are an AI assistant that parses natural language scheduling requests.
Extract the following information from the user's request:

1. Participants: Who should attend (names or emails)
2. Date/Time: When the meeting should be scheduled
3. Duration: How long the meeting should last (default 30 minutes)
4. Title: A brief title for the meeting

User request: "{request}"

Return a JSON object with this EXACT structure (no markdown, no code blocks):
{
  "participants": ["name1", "name2"],
  "date": "YYYY-MM-DD",
  "time": "HH:MM",
  "duration": 30,
  "title": "Meeting title",
  "description": "Optional description"
}

Rules:
- If date/time is relative (e.g., "next Tuesday", "tomorrow"), calculate the actual date in YYYY-MM-DD format
- If time is vague (e.g., "afternoon", "morning"), use: "afternoon" = "14:00", "morning" = "10:00", "evening" = "18:00"
- If no title is provided, generate a reasonable one based on the participants
- Always include at least one participant if mentioned
- If no date mentioned, use today's date: {today_date}

Return ONLY the JSON object, nothing else.`;

// Demo mode - use mock responses when API fails
const DEMO_MODE = process.env.DEMO_MODE === 'true' || process.env.NODE_ENV === 'demo';

function parseRequestMock(request) {
  // Simple rule-based parser for demo mode
  const lowerRequest = request.toLowerCase();
  const today = new Date();
  
  // Extract date
  let date = new Date();
  if (lowerRequest.includes('tomorrow')) {
    date = new Date(today.getTime() + 24 * 60 * 60 * 1000);
  } else if (lowerRequest.includes('next week')) {
    date = new Date(today.getTime() + 7 * 24 * 60 * 60 * 1000);
  } else if (lowerRequest.match(/\d+\s*(day|days)/)) {
    const days = parseInt(lowerRequest.match(/(\d+)\s*(day|days)/)?.[1] || '1');
    date = new Date(today.getTime() + days * 24 * 60 * 60 * 1000);
  }
  
  // Extract time
  let time = '10:00';
  if (lowerRequest.includes('afternoon')) time = '14:00';
  else if (lowerRequest.includes('morning')) time = '10:00';
  else if (lowerRequest.includes('evening')) time = '18:00';
  else {
    const timeMatch = lowerRequest.match(/(\d{1,2}):?(\d{2})?\s*(am|pm)?/i);
    if (timeMatch) {
      let hour = parseInt(timeMatch[1]);
      const minute = timeMatch[2] ? parseInt(timeMatch[2]) : 0;
      const period = timeMatch[3]?.toLowerCase();
      if (period === 'pm' && hour !== 12) hour += 12;
      if (period === 'am' && hour === 12) hour = 0;
      time = `${hour.toString().padStart(2, '0')}:${minute.toString().padStart(2, '0')}`;
    }
  }
  
  // Extract participants
  const participants = [];
  const emailRegex = /[\w\.-]+@[\w\.-]+\.\w+/g;
  const emails = request.match(emailRegex);
  if (emails) participants.push(...emails);
  
  // Extract names (simple pattern matching)
  const namePatterns = [
    /\bwith\s+([A-Z][a-z]+\s+[A-Z][a-z]+)\b/,
    /\b([A-Z][a-z]+\s+[A-Z][a-z]+)\s+and/,
  ];
  namePatterns.forEach(pattern => {
    const match = request.match(pattern);
    if (match) participants.push(match[1]);
  });
  
  // Extract duration
  let duration = 30;
  const durationMatch = lowerRequest.match(/(\d+)\s*(minute|min|hour|hr)/);
  if (durationMatch) {
    duration = parseInt(durationMatch[1]);
    if (durationMatch[2].includes('hour') || durationMatch[2].includes('hr')) {
      duration *= 60;
    }
  }
  
  // Generate title
  let title = 'Meeting';
  if (lowerRequest.includes('review')) title = 'Review Meeting';
  else if (lowerRequest.includes('discuss')) title = 'Discussion';
  else if (lowerRequest.includes('plan')) title = 'Planning Meeting';
  else if (participants.length > 0) title = `Meeting with ${participants[0]}`;
  
  return {
    participants: participants.length > 0 ? participants : ['Team'],
    date: date.toISOString().split('T')[0],
    time,
    duration,
    title,
    description: request
  };
}

async function parseSchedulingIntent(request) {
  try {
    // DEMO MODE: Use mock parser if API fails or demo mode is enabled
    if (DEMO_MODE) {
      logger.info('Using demo mode for scheduling intent parsing');
      return parseRequestMock(request);
    }
    
    if (!genAI || !process.env.GEMINI_API_KEY) {
      logger.warn('Gemini API key not configured, using demo mode');
      return parseRequestMock(request);
    }
    
    // Try gemini-1.5-pro first, fallback to gemini-pro
    let model;
    try {
      model = genAI.getGenerativeModel({ model: 'gemini-1.5-pro' });
    } catch (e) {
      model = genAI.getGenerativeModel({ model: 'gemini-pro' });
    }
    
    const today = new Date().toISOString().split('T')[0];
    const prompt = SCHEDULING_PROMPT
      .replace('{request}', request)
      .replace('{today_date}', today) + 
      '\n\nCRITICAL: Return ONLY the raw JSON object. No markdown formatting, no code blocks, no explanations, no backticks.';
    
    logger.info('Calling Gemini API for scheduling intent parsing...');
    const result = await model.generateContent(prompt);
    const response = await result.response;
    let content = response.text();
    
    logger.info('Gemini response received:', content.substring(0, 200));
    
    // Clean up the response - remove markdown code blocks if present
    content = content.trim();
    if (content.startsWith('```json')) {
      content = content.replace(/```json\n?/g, '').replace(/```\n?/g, '');
    } else if (content.startsWith('```')) {
      content = content.replace(/```\n?/g, '');
    }
    
    // Extract JSON from response (in case there's extra text)
    const jsonMatch = content.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      logger.error('No JSON found in response:', content);
      throw new Error('Invalid response format from AI service');
    }
    
    const jsonStr = jsonMatch[0];
    let parsed;
    
    try {
      parsed = JSON.parse(jsonStr);
    } catch (parseError) {
      logger.error('JSON parse error:', parseError.message);
      logger.error('Attempted to parse:', jsonStr);
      throw new Error(`Failed to parse JSON response: ${parseError.message}`);
    }
    
    // Validate required fields
    if (!parsed.participants || !Array.isArray(parsed.participants)) {
      parsed.participants = [];
    }
    if (!parsed.date) {
      // Default to today if no date provided
      parsed.date = new Date().toISOString().split('T')[0];
    }
    if (!parsed.time) {
      parsed.time = '10:00'; // Default time
    }
    if (!parsed.duration) {
      parsed.duration = 30; // Default 30 minutes
    }
    if (!parsed.title) {
      parsed.title = 'Meeting';
    }
    
    // Normalize date to ISO format (YYYY-MM-DD)
    if (parsed.date) {
      try {
        const date = new Date(parsed.date);
        if (isNaN(date.getTime())) {
          // If date parsing fails, try to parse relative dates
          parsed.date = new Date().toISOString().split('T')[0];
        } else {
          parsed.date = date.toISOString().split('T')[0];
        }
      } catch (e) {
        parsed.date = new Date().toISOString().split('T')[0];
      }
    }
    
    logger.info('Successfully parsed scheduling intent:', parsed);
    return parsed;
  } catch (error) {
    logger.error('Error parsing scheduling intent:', {
      error: error.message,
      stack: error.stack,
      request: request
    });
    
    // Provide more specific error messages
    if (error.message.includes('API key')) {
      throw new Error('Gemini API key not configured. Please check your .env file.');
    } else if (error.message.includes('JSON')) {
      throw new Error('Failed to parse scheduling request. Please try rephrasing your request.');
    } else if (error.message.includes('quota') || error.message.includes('rate')) {
      // Fallback to mock parser on rate limit
      logger.warn('API rate limit exceeded, using demo mode fallback');
      return parseRequestMock(request);
    } else {
      // Fallback to mock parser on any error
      logger.warn(`API error: ${error.message}, using demo mode fallback`);
      return parseRequestMock(request);
    }
  }
}

module.exports = {
  parseSchedulingIntent
};
