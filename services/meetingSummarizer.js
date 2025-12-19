const { GoogleGenerativeAI } = require('@google/generative-ai');
const { logger } = require('../utils/logger');

const genAI = process.env.GEMINI_API_KEY 
  ? new GoogleGenerativeAI(process.env.GEMINI_API_KEY)
  : null;

const SUMMARIZATION_PROMPT = `You are an AI assistant that creates concise meeting summaries.
Analyze the following meeting transcript and create:

1. A brief summary (2-3 paragraphs)
2. Key decisions made
3. Action items with assignees (if mentioned)

Meeting Transcript:
{transcript}

Return a JSON object with this EXACT structure (no markdown, no code blocks):
{
  "summary": "Brief summary of the meeting",
  "decisions": ["Decision 1", "Decision 2"],
  "action_items": [
    {
      "text": "Action item description",
      "assignee": "Name or null"
    }
  ]
}

Rules:
- Summary should be 2-3 paragraphs covering key points discussed
- Decisions should be a list of concrete decisions made
- Action items should include who needs to do what
- If no decisions or action items, use empty arrays

Return ONLY the JSON object, nothing else.`;

// Demo mode - use mock responses when API fails
const DEMO_MODE = process.env.DEMO_MODE === 'true' || process.env.NODE_ENV === 'demo';

function summarizeMeetingMock(transcript) {
  // Simple rule-based summarizer for demo mode
  const lines = transcript.split('\n').filter(l => l.trim().length > 0);
  const speakers = new Set();
  const decisions = [];
  const actionItems = [];
  
  // Extract speakers
  lines.forEach(line => {
    const speakerMatch = line.match(/^([A-Z][a-z]+\s*[A-Z]?[a-z]*):/);
    if (speakerMatch) speakers.add(speakerMatch[1]);
  });
  
  // Extract decisions (lines with "decide", "decided", "will", "should")
  lines.forEach(line => {
    const lowerLine = line.toLowerCase();
    if (lowerLine.includes('decide') || lowerLine.includes('decided') || 
        (lowerLine.includes('will') && !lowerLine.includes('will not'))) {
      decisions.push(line.replace(/^[^:]+:\s*/, ''));
    }
  });
  
  // Extract action items (lines with "will", "need to", "should", "I'll")
  lines.forEach(line => {
    const lowerLine = line.toLowerCase();
    if (lowerLine.includes('will') || lowerLine.includes('need to') || 
        lowerLine.includes("i'll") || lowerLine.includes("we'll")) {
      const text = line.replace(/^[^:]+:\s*/, '');
      const assigneeMatch = line.match(/^([A-Z][a-z]+(?:\s+[A-Z][a-z]+)?):/);
      actionItems.push({
        text,
        assignee: assigneeMatch ? assigneeMatch[1] : null
      });
    }
  });
  
  // Generate summary
  const summary = `Meeting attended by ${Array.from(speakers).join(', ')}.
  
${lines.slice(0, 3).join(' ')} ${lines.length > 3 ? '...' : ''}

Key topics discussed: ${transcript.substring(0, 200)}...`;
  
  return {
    summary: summary.trim(),
    decisions: decisions.slice(0, 5),
    actionItems: actionItems.slice(0, 5)
  };
}

async function summarizeMeeting(transcript) {
  try {
    if (!transcript || transcript.trim().length === 0) {
      throw new Error('Transcript is empty');
    }
    
    // DEMO MODE: Use mock summarizer if API fails or demo mode is enabled
    if (DEMO_MODE) {
      logger.info('Using demo mode for meeting summarization');
      return summarizeMeetingMock(transcript);
    }
    
    if (!genAI || !process.env.GEMINI_API_KEY) {
      logger.warn('Gemini API key not configured, using demo mode');
      return summarizeMeetingMock(transcript);
    }
    
    if (!transcript || transcript.trim().length === 0) {
      throw new Error('Transcript is empty');
    }
    
    // Try gemini-1.5-pro first, fallback to gemini-pro
    let model;
    try {
      model = genAI.getGenerativeModel({ model: 'gemini-1.5-pro' });
    } catch (e) {
      model = genAI.getGenerativeModel({ model: 'gemini-pro' });
    }
    
    // Truncate very long transcripts to avoid token limits (keep first 8000 chars)
    const processedTranscript = transcript.length > 8000 
      ? transcript.substring(0, 8000) + '... (transcript truncated)'
      : transcript;
    
    const prompt = SUMMARIZATION_PROMPT.replace('{transcript}', processedTranscript) + 
      '\n\nCRITICAL: Return ONLY the raw JSON object. No markdown formatting, no code blocks, no explanations, no backticks.';
    
    logger.info('Calling Gemini API for meeting summarization...');
    logger.info('Transcript length:', processedTranscript.length);
    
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
    
    // Validate and set defaults
    const summary = {
      summary: parsed.summary || 'No summary generated.',
      decisions: Array.isArray(parsed.decisions) ? parsed.decisions : [],
      actionItems: Array.isArray(parsed.action_items) ? parsed.action_items : []
    };
    
    // Ensure action items have correct structure
    summary.actionItems = summary.actionItems.map(item => {
      if (typeof item === 'string') {
        return { text: item, assignee: null };
      }
      return {
        text: item.text || item,
        assignee: item.assignee || null
      };
    });
    
    logger.info('Successfully summarized meeting. Summary length:', summary.summary.length);
    return summary;
  } catch (error) {
    logger.error('Error summarizing meeting:', {
      error: error.message,
      stack: error.stack,
      transcriptLength: transcript ? transcript.length : 0
    });
    
    // Provide more specific error messages
    if (error.message.includes('API key')) {
      throw new Error('Gemini API key not configured. Please check your .env file.');
    } else if (error.message.includes('JSON')) {
      throw new Error('Failed to parse meeting summary. The AI service returned an invalid response.');
    } else if (error.message.includes('quota') || error.message.includes('rate')) {
      // Fallback to mock summarizer on rate limit
      logger.warn('API rate limit exceeded, using demo mode fallback');
      return summarizeMeetingMock(transcript);
    } else if (error.message.includes('empty')) {
      throw new Error('Transcript cannot be empty.');
    } else {
      // Fallback to mock summarizer on any error
      logger.warn(`API error: ${error.message}, using demo mode fallback`);
      return summarizeMeetingMock(transcript);
    }
  }
}

module.exports = {
  summarizeMeeting
};
