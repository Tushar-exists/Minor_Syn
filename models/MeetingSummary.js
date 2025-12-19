const pool = require('../config/database');

class MeetingSummary {
  static async create({ transcript, summary, actionItems, decisions, participants, meetingDate, createdBy }) {
    const query = `
      INSERT INTO meeting_summaries (transcript, summary, action_items, decisions, participants, meeting_date, created_by)
      VALUES ($1, $2, $3, $4, $5, $6, $7)
      RETURNING id, transcript, summary, action_items, decisions, participants, meeting_date, created_by, created_at
    `;
    
    const result = await pool.query(query, [
      transcript,
      summary,
      JSON.stringify(actionItems || []),
      JSON.stringify(decisions || []),
      participants,
      meetingDate,
      createdBy
    ]);
    const row = result.rows[0];
    // Parse JSON fields
    if (row && row.action_items) {
      row.action_items = typeof row.action_items === 'string' 
        ? JSON.parse(row.action_items) 
        : row.action_items;
    }
    if (row && row.decisions) {
      row.decisions = typeof row.decisions === 'string' 
        ? JSON.parse(row.decisions) 
        : row.decisions;
    }
    return row;
  }

  static async findById(id) {
    const query = 'SELECT * FROM meeting_summaries WHERE id = $1';
    const result = await pool.query(query, [id]);
    const row = result.rows[0];
    if (row) {
      if (row.action_items) {
        row.action_items = typeof row.action_items === 'string' 
          ? JSON.parse(row.action_items) 
          : row.action_items;
      }
      if (row.decisions) {
        row.decisions = typeof row.decisions === 'string' 
          ? JSON.parse(row.decisions) 
          : row.decisions;
      }
    }
    return row;
  }

  static async findByUserId(userId, limit = 50) {
    const query = `
      SELECT * FROM meeting_summaries 
      WHERE created_by = $1 OR $1 = ANY(participants)
      ORDER BY created_at DESC
      LIMIT $2
    `;
    const result = await pool.query(query, [userId, limit]);
    
    // Parse JSONB fields
    return result.rows.map(row => ({
      ...row,
      action_items: typeof row.action_items === 'string' 
        ? JSON.parse(row.action_items) 
        : row.action_items || [],
      decisions: typeof row.decisions === 'string' 
        ? JSON.parse(row.decisions) 
        : row.decisions || []
    }));
  }
}

module.exports = MeetingSummary;

