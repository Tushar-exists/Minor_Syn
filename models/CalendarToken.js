const pool = require('../config/database');

class CalendarToken {
  static async createOrUpdate(userId, accessToken, refreshToken, expiresAt) {
    const query = `
      INSERT INTO calendar_tokens (user_id, access_token, refresh_token, expires_at)
      VALUES ($1, $2, $3, $4)
      ON CONFLICT (user_id) 
      DO UPDATE SET 
        access_token = EXCLUDED.access_token,
        refresh_token = EXCLUDED.refresh_token,
        expires_at = EXCLUDED.expires_at,
        updated_at = CURRENT_TIMESTAMP
      RETURNING id, user_id, expires_at, created_at
    `;
    
    const result = await pool.query(query, [userId, accessToken, refreshToken, expiresAt]);
    return result.rows[0];
  }

  static async findByUserId(userId) {
    const query = 'SELECT * FROM calendar_tokens WHERE user_id = $1';
    const result = await pool.query(query, [userId]);
    return result.rows[0];
  }

  static async deleteByUserId(userId) {
    const query = 'DELETE FROM calendar_tokens WHERE user_id = $1 RETURNING id';
    const result = await pool.query(query, [userId]);
    return result.rows[0];
  }
}

module.exports = CalendarToken;

