# 🚀 SYNAPSE - AI-Powered Organizational Intelligence Platform

**Created by TUSHAR**

---

## Quick Start

### Step 1: Start the Application
**Double-click `SYNAPSE.bat`**

That's it! The script handles everything automatically.

### Step 2: Login
- **Email:** `alex.chen@synapse.com`
- **Password:** `demo123`

---

## What SYNAPSE.bat Does

1. ✅ Kills any existing processes
2. ✅ Starts Docker services (Redis, RabbitMQ)
3. ✅ Enables demo mode (everything works without API limits)
4. ✅ Seeds demo data (users, conversations, analytics)
5. ✅ Starts Backend (Port 3000)
6. ✅ Starts Athena Analytics (Port 8000)
7. ✅ Starts Frontend (Port 3001)
8. ✅ Opens browser automatically

---

## Service URLs

| Service | URL |
|---------|-----|
| Frontend | http://localhost:3001 |
| Backend | http://localhost:3000 |
| Athena | http://localhost:8000 |

---

## Features

### 📊 Dashboard
Real-time organizational metrics:
- Productivity Score
- Engagement Level
- Burnout Risk Detection
- Sentiment Trends

### 💬 Chat
Real-time messaging with:
- Instant message delivery
- Typing indicators
- Online status
- Conversation history
- **🔍 Semantic Search** (MiniLM embeddings)

### 🧠 Athena Analytics
AI-powered insights:
- Sentiment analysis charts
- Health metrics radar
- Action items extraction
- Collaboration graphs

### 📅 AI Scheduler
Natural language scheduling:
- Type: "Book a meeting with Sarah tomorrow at 2pm"
- AI parses your request
- Finds available time slots
- Creates calendar events

### 📝 Meeting Summarizer
Automatic summary generation:
- Paste meeting transcript
- Get concise summary
- Extract decisions
- List action items

---

## Demo Users (All have `demo123` password)

| User | Email | Productivity | Burnout |
|------|-------|-------------|---------|
| **Alex Chen** | alex.chen@synapse.com | 85% | Low (15%) |
| **Lisa Wang** | lisa.wang@synapse.com | 90% | Very Low (8%) |
| **Emily Davis** | emily.davis@synapse.com | 88% | Very Low (10%) |
| **Michael Rodriguez** | michael.r@synapse.com | 72% | High (45%) |
| **James Wilson** | james.w@synapse.com | 75% | Medium (35%) |

**Each user has different metrics** - great for showing varied data!

---

## Stopping Services

Run: `SYNAPSE.bat stop`

---

## Detailed Tutorial

See **`COMPLETE_TUTORIAL.md`** for:
- Full presentation walkthrough
- Example inputs for scheduler
- Sample meeting transcripts
- Talking points
- Troubleshooting guide

---

## Tech Stack

- **Frontend:** Next.js 14, React, Tailwind CSS, Shadcn/UI, Framer Motion
- **Backend:** Node.js, Express, Socket.IO
- **AI:** Google Gemini (with demo mode fallback)
- **Database:** PostgreSQL
- **Cache:** Redis
- **Queue:** RabbitMQ

---

**Ready to go? Double-click `SYNAPSE.bat` and you're live! 🎉**
