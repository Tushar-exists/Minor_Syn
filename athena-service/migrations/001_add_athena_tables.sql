-- Athena Service Database Schema Extensions

-- Sentiment Analysis Table
CREATE TABLE IF NOT EXISTS sentiment_analyses (
    id SERIAL PRIMARY KEY,
    message_id INTEGER REFERENCES messages(id) ON DELETE CASCADE,
    sentiment_score NUMERIC(5, 4) NOT NULL CHECK (sentiment_score >= -1 AND sentiment_score <= 1),
    emotion VARCHAR(50),
    confidence NUMERIC(5, 4),
    analyzed_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_sentiment_message_id ON sentiment_analyses(message_id);
CREATE INDEX IF NOT EXISTS idx_sentiment_analyzed_at ON sentiment_analyses(analyzed_at);

-- Action Items Table
CREATE TABLE IF NOT EXISTS action_items (
    id SERIAL PRIMARY KEY,
    message_id INTEGER REFERENCES messages(id) ON DELETE CASCADE,
    extracted_text TEXT NOT NULL,
    assignee_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
    status VARCHAR(20) DEFAULT 'pending' CHECK (status IN ('pending', 'in_progress', 'completed', 'cancelled')),
    due_date TIMESTAMP WITH TIME ZONE,
    confidence NUMERIC(5, 4),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_action_items_message_id ON action_items(message_id);
CREATE INDEX IF NOT EXISTS idx_action_items_assignee ON action_items(assignee_id);
CREATE INDEX IF NOT EXISTS idx_action_items_status ON action_items(status);

-- Decisions Table
CREATE TABLE IF NOT EXISTS decisions (
    id SERIAL PRIMARY KEY,
    message_id INTEGER REFERENCES messages(id) ON DELETE CASCADE,
    decision_text TEXT NOT NULL,
    participants INTEGER[],
    confidence NUMERIC(5, 4),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_decisions_message_id ON decisions(message_id);
CREATE INDEX IF NOT EXISTS idx_decisions_created_at ON decisions(created_at);

-- Team Metrics Table (Weekly Aggregations)
CREATE TABLE IF NOT EXISTS team_metrics (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
    week_start DATE NOT NULL,
    productivity_score NUMERIC(5, 2),
    engagement_score NUMERIC(5, 2),
    burnout_risk NUMERIC(5, 2) CHECK (burnout_risk >= 0 AND burnout_risk <= 100),
    message_count INTEGER DEFAULT 0,
    avg_sentiment NUMERIC(5, 4),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(user_id, week_start)
);

CREATE INDEX IF NOT EXISTS idx_team_metrics_user_week ON team_metrics(user_id, week_start);
CREATE INDEX IF NOT EXISTS idx_team_metrics_week_start ON team_metrics(week_start);

-- Collaboration Graphs Table (Weekly Aggregations)
CREATE TABLE IF NOT EXISTS collaboration_graphs (
    id SERIAL PRIMARY KEY,
    user1_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
    user2_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
    interaction_count INTEGER DEFAULT 0,
    last_interaction TIMESTAMP WITH TIME ZONE,
    week_start DATE NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(user1_id, user2_id, week_start),
    CHECK (user1_id < user2_id)
);

CREATE INDEX IF NOT EXISTS idx_collab_graph_users ON collaboration_graphs(user1_id, user2_id);
CREATE INDEX IF NOT EXISTS idx_collab_graph_week ON collaboration_graphs(week_start);

-- Meeting Summaries Table (for Scheduler phase)
CREATE TABLE IF NOT EXISTS meeting_summaries (
    id SERIAL PRIMARY KEY,
    transcript TEXT NOT NULL,
    summary TEXT NOT NULL,
    action_items JSONB,
    decisions JSONB,
    participants INTEGER[],
    meeting_date TIMESTAMP WITH TIME ZONE,
    created_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Add decisions column if it doesn't exist (for existing databases)
DO $$ 
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'meeting_summaries' AND column_name = 'decisions'
    ) THEN
        ALTER TABLE meeting_summaries ADD COLUMN decisions JSONB;
    END IF;
END $$;

CREATE INDEX IF NOT EXISTS idx_meeting_summaries_created_by ON meeting_summaries(created_by);
CREATE INDEX IF NOT EXISTS idx_meeting_summaries_meeting_date ON meeting_summaries(meeting_date);

-- Calendar Tokens Table (for Scheduler phase)
CREATE TABLE IF NOT EXISTS calendar_tokens (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id) ON DELETE CASCADE UNIQUE,
    access_token TEXT NOT NULL,
    refresh_token TEXT,
    expires_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_calendar_tokens_user_id ON calendar_tokens(user_id);

-- Update triggers for updated_at columns
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
   NEW.updated_at = CURRENT_TIMESTAMP;
   RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS update_action_items_updated_at ON action_items;
CREATE TRIGGER update_action_items_updated_at 
BEFORE UPDATE ON action_items 
FOR EACH ROW 
EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_calendar_tokens_updated_at ON calendar_tokens;
CREATE TRIGGER update_calendar_tokens_updated_at 
BEFORE UPDATE ON calendar_tokens 
FOR EACH ROW 
EXECUTE FUNCTION update_updated_at_column();

