# SYNAPSE - AI-Powered Organizational Intelligence Platform

## Project Overview

SYNAPSE is a full-stack SaaS application designed to enhance organizational communication and provide AI-driven insights into team dynamics. The platform combines real-time messaging, semantic search, organizational analytics, and AI-powered automation tools.

**Author:** TUSHAR  
**Project Type:** B.Tech Final Year Project  
**Domain:** Enterprise Communication & AI Analytics

---

## Architecture

### System Architecture
```
┌─────────────────────────────────────────────────────────────────┐
│                     FRONTEND (Next.js 14)                       │
│              React 18 + Tailwind CSS + Shadcn/UI                │
│                        Port: 3001                               │
├─────────────────────────────────────────────────────────────────┤
│                     BACKEND (Node.js/Express)                   │
│                Socket.IO + REST API + JWT Auth                  │
│                        Port: 3000                               │
├─────────────────────────────────────────────────────────────────┤
│                   AI SERVICES (Python/FastAPI)                  │
│                   Athena Analytics Engine                       │
│                        Port: 8000                               │
├─────────────────────────────────────────────────────────────────┤
│                      DATA LAYER                                 │
│   PostgreSQL (pgvector) │ Redis (Cache) │ RabbitMQ (Queue)     │
└─────────────────────────────────────────────────────────────────┘
```

### Tech Stack

**Frontend:**
- Next.js 14 (React 18) with App Router
- TypeScript for type safety
- Tailwind CSS for styling
- Shadcn/UI component library
- Framer Motion for animations
- Recharts for data visualization
- React Query for server state management
- Socket.IO Client for real-time communication

**Backend:**
- Node.js with Express.js
- Socket.IO for WebSocket connections
- JWT (JSON Web Tokens) for authentication
- bcryptjs for password hashing
- Winston for logging
- Helmet for security headers
- CORS middleware

**AI/ML Services:**
- Python with FastAPI
- Google Gemini API for natural language processing
- HuggingFace Transformers (sentence-transformers/all-MiniLM-L6-v2) for embeddings
- Custom sentiment analysis pipeline
- Natural language intent parsing

**Database & Infrastructure:**
- PostgreSQL with pgvector extension for vector similarity search
- Redis for caching and session management
- RabbitMQ for message queuing between services
- Docker & Docker Compose for containerization

---

## Core Features

### 1. Real-Time Chat System
- **WebSocket-based messaging** using Socket.IO
- **Optimistic UI updates** - messages appear instantly before server confirmation
- **Typing indicators** - shows when other users are typing
- **Online presence detection** - real-time user status
- **Message persistence** - all conversations stored in PostgreSQL

### 2. Semantic Search (MiniLM Embeddings)
- **Vector embeddings** generated using all-MiniLM-L6-v2 model
- **Cosine similarity search** using pgvector extension
- **Semantic understanding** - finds messages by meaning, not just keywords
- **Similarity scoring** - shows relevance percentage for each result
- Example: Searching "frustrated" also finds "overwhelmed", "stressed", "struggling"

### 3. Athena Analytics Engine
The AI-powered analytics module provides:

**Productivity Health Check:**
- Per-user productivity scores (0-100%)
- Team engagement metrics
- Burnout risk detection and alerts
- Weekly trend analysis

**Sentiment Analysis:**
- Real-time message sentiment scoring (-1 to +1)
- Emotion classification (positive/neutral/negative)
- 30-day sentiment trend visualization
- Team mood tracking

**Action Item Extraction:**
- AI-powered extraction of tasks from conversations
- Automatic assignee detection
- Status tracking (pending/in_progress/completed)

**Collaboration Graphs:**
- Visualization of team communication patterns
- Interaction frequency analysis
- Cross-team collaboration metrics

### 4. AI Scheduler
**Natural Language Meeting Scheduling:**
- Input: "Book a meeting with Sarah tomorrow at 2pm for project review"
- AI parses: participants, date, time, duration, title
- Finds available time slots
- Creates calendar events

**Features:**
- Google Calendar API integration
- Free/busy time checking
- Multi-participant availability
- Demo mode for presentation without API limits

### 5. Meeting Summarizer
**Automatic Meeting Summary Generation:**
- Input: Meeting transcript (text)
- Output: 
  - Concise summary (2-3 paragraphs)
  - Key decisions made
  - Action items with assignees

**Technology:**
- Google Gemini API for summarization
- Structured JSON output parsing
- Fallback to rule-based extraction in demo mode

---

## Database Schema

### Core Tables:
```sql
-- Users table with authentication
users (id, name, email, password_hash, created_at)

-- Messages with vector embeddings for semantic search
messages (id, sender_id, receiver_id, message, embedding vector(384), created_at)

-- Sentiment analysis results
sentiment_analyses (id, message_id, sentiment_score, emotion, confidence, analyzed_at)

-- Team productivity metrics
team_metrics (id, user_id, week_start, productivity_score, engagement_score, burnout_risk)

-- Extracted action items
action_items (id, message_id, extracted_text, assignee_id, status, due_date)

-- Decisions extracted from conversations
decisions (id, message_id, decision_text, participants, created_at)

-- Collaboration tracking
collaboration_graphs (id, user1_id, user2_id, interaction_count, last_interaction, week_start)

-- Meeting summaries
meeting_summaries (id, transcript, summary, action_items, decisions, participants, meeting_date)
```

---

## Security Features

1. **Authentication:**
   - JWT-based stateless authentication
   - bcrypt password hashing (10 rounds)
   - Token expiration and refresh

2. **API Security:**
   - Helmet.js for HTTP security headers
   - CORS configuration for allowed origins
   - Rate limiting on endpoints
   - Input validation using Zod schemas

3. **Data Protection:**
   - Parameterized SQL queries (SQL injection prevention)
   - XSS protection through React's default escaping
   - Secure WebSocket connections

---

## Key Technical Implementations

### 1. Vector Similarity Search
```javascript
// Semantic search using pgvector
SELECT message, 1 - (embedding <=> $1) as similarity
FROM messages
WHERE embedding IS NOT NULL
ORDER BY embedding <=> $1
LIMIT 10;
```

### 2. Real-Time Architecture
```javascript
// Socket.IO event handling
socket.on('new_message', (message) => {
  // Broadcast to receiver
  io.to(receiverSocketId).emit('new_message', message);
});
```

### 3. AI Intent Parsing
```javascript
// Natural language to structured data
Input: "Book meeting with John next Tuesday at 2pm"
Output: {
  participants: ["John"],
  date: "2024-12-24",
  time: "14:00",
  duration: 30,
  title: "Meeting with John"
}
```

---

## Demo Data

The system includes pre-seeded demo data:
- **8 demo users** with varied productivity profiles
- **107 messages** across 8 conversations
- **48 sentiment analyses**
- **34 action items** extracted
- **5 decisions** identified
- **Full embeddings** for semantic search

### User Profiles:
| User | Productivity | Engagement | Burnout Risk |
|------|-------------|------------|--------------|
| Lisa Wang | 90% | 95% | 8% (Low) |
| Emily Davis | 88% | 92% | 10% (Low) |
| Alex Chen | 85% | 90% | 15% (Low) |
| David Kim | 82% | 88% | 20% (Low) |
| Rachel Brown | 80% | 82% | 28% (Medium) |
| Sarah Johnson | 78% | 85% | 25% (Medium) |
| James Wilson | 75% | 78% | 35% (High) |
| Michael Rodriguez | 72% | 70% | 45% (High) |

---

## Project Structure

```
SYNAPSE/
├── frontend/                 # Next.js frontend application
│   ├── app/                  # App router pages
│   │   ├── (auth)/           # Login/signup pages
│   │   └── (dashboard)/      # Protected dashboard pages
│   ├── components/           # React components
│   ├── hooks/                # Custom React hooks
│   ├── lib/                  # Utilities and API client
│   └── contexts/             # React contexts (Socket, Auth)
│
├── routes/                   # Express API routes
│   ├── auth.js               # Authentication endpoints
│   ├── messages.js           # Chat & semantic search
│   ├── analytics.js          # Athena analytics
│   ├── scheduler.js          # AI scheduling
│   └── meetings.js           # Meeting summaries
│
├── services/                 # Business logic
│   ├── embeddingService.js   # MiniLM embeddings
│   ├── intentParser.js       # NL scheduling parser
│   ├── meetingSummarizer.js  # AI summarization
│   ├── calendarService.js    # Google Calendar
│   └── analyticsDirect.js    # Direct DB analytics
│
├── models/                   # Data models
├── middleware/               # Express middleware
├── scripts/                  # Seeding & utilities
├── athena-service/           # Python FastAPI service
└── docker-compose.yml        # Container orchestration
```

---

## Deployment

### Local Development:
```bash
# Single command to start everything
SYNAPSE.bat
```

### Production Considerations:
- Environment variables for secrets
- Database connection pooling
- Redis cluster for caching
- Load balancing for multiple instances
- SSL/TLS termination

---

## Future Enhancements

1. **Advanced NLP:** Fine-tuned models for domain-specific analysis
2. **Video Integration:** Meeting transcription from video calls
3. **Slack/Teams Integration:** Cross-platform messaging
4. **Mobile App:** React Native companion app
5. **Advanced Analytics:** Predictive burnout detection
6. **Multi-tenancy:** Organization-based data isolation

---

## Conclusion

SYNAPSE demonstrates a comprehensive full-stack implementation combining:
- Modern web technologies (Next.js, React, Node.js)
- Real-time communication (WebSockets)
- AI/ML integration (embeddings, NLP, sentiment analysis)
- Database optimization (vector search, caching)
- Production-ready architecture (containerization, security)

The project showcases practical applications of AI in organizational settings, providing actionable insights from communication data while maintaining a polished, production-quality user interface.

---

**Repository:** Local Development  
**Live Demo:** localhost:3001  
**Technologies:** 15+ major frameworks/libraries  
**Lines of Code:** ~10,000+  
**Database Tables:** 8 core tables  
**API Endpoints:** 20+ REST endpoints  
**Real-time Events:** 5+ Socket.IO events

