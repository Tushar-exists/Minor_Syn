# SYNAPSE - Complete Tutorial & Presentation Guide
## Created by TUSHAR

---

# 🚀 HOW TO START THE APPLICATION

## Step 1: Start Everything
**Double-click `SYNAPSE.bat`** - That's it!

The script will:
1. Kill any existing processes
2. Start Docker services (Redis, RabbitMQ)
3. Enable demo mode (so everything works without API limits)
4. Seed demo data (users, conversations, analytics)
5. Start all 3 services
6. Open browser automatically

## Step 2: Login (Any User!)
| User | Email | Password | Productivity | Engagement | Burnout |
|------|-------|----------|--------------|------------|---------|
| Alex Chen | alex.chen@synapse.com | demo123 | 85% | 90% | 15% |
| Sarah Johnson | sarah.j@synapse.com | demo123 | 78% | 85% | 25% |
| Michael Rodriguez | michael.r@synapse.com | demo123 | 72% | 70% | 45% |
| Emily Davis | emily.davis@synapse.com | demo123 | 88% | 92% | 10% |
| David Kim | david.kim@synapse.com | demo123 | 82% | 88% | 20% |
| Lisa Wang | lisa.wang@synapse.com | demo123 | 90% | 95% | 8% |
| James Wilson | james.w@synapse.com | demo123 | 75% | 78% | 35% |
| Rachel Brown | rachel.brown@synapse.com | demo123 | 80% | 82% | 28% |

**Note:** Each user has different metrics! Great for showing varied data to professor.

---

# 📱 APPLICATION WALKTHROUGH

## 1. Dashboard (Home Page)
After login, you'll see the **Dashboard** with:

### What to Show:
- **Productivity Score**: Team productivity metric (0-100)
- **Engagement Score**: How engaged the team is (0-100)
- **Burnout Risk**: Risk indicator (lower is better)
- **Sentiment Trends**: Graph showing team mood over time

### Talking Points:
> "The dashboard provides real-time organizational intelligence. We can see productivity metrics, engagement levels, and even detect potential burnout risks before they become problems."

---

## 2. Chat Section
Click **"Chat"** in the sidebar.

### What to Show:
1. **User List**: Shows all team members on the left
2. **Select a User**: Click on "Sarah Johnson" or any other user
3. **View Conversation**: Pre-seeded conversations will appear
4. **Send a Message**: Type "Hello, this is a demo message!" and press Enter
5. **Real-time**: Message appears instantly (optimistic UI)

### 🔍 Semantic Search Feature (MiniLM)
In the search bar at the top, try searching:
- `"project deadline"` - finds messages about deadlines
- `"team meeting"` - finds meeting-related messages
- `"frustrated"` - finds messages with negative sentiment
- `"great job"` - finds positive messages

**Key Point:** This uses MiniLM embeddings (all-MiniLM-L6-v2) for semantic similarity, not just keyword matching!

### Talking Points:
> "The chat system uses Socket.IO for real-time messaging. Notice how messages appear instantly - that's optimistic UI updates."
> 
> "We also have **semantic search** using MiniLM embeddings. Unlike keyword search, this understands meaning. For example, searching 'help with work' will also find messages about 'struggling' or 'overwhelmed'."

---

## 3. Athena Analytics
Click **"Athena"** in the sidebar.

### What to Show:
1. **Sentiment Trends Chart**: Line graph of team sentiment over 30 days
2. **Health Metrics Radar**: Multi-dimensional view of productivity, engagement, sentiment
3. **Action Items**: AI-extracted tasks from conversations
4. **Collaboration Graph**: Who talks to whom most

### Talking Points:
> "Athena is our AI-powered analytics engine. It analyzes all conversations to extract sentiment, action items, and decisions. This helps management understand team dynamics and identify issues early."

---

## 4. AI Scheduler
Click **"Scheduler"** in the sidebar.

### What to Show:

#### A) Schedule a Meeting (Left Card)
Type in the input field:
```
Book a meeting with Sarah Johnson tomorrow at 2pm for project review
```

Click **"Schedule"** button.

**Result:** The AI will:
- Parse your natural language request
- Extract participants (Sarah Johnson)
- Determine date/time (tomorrow 2pm)
- Find available slots
- Show suggested times

Click **"Confirm"** on any suggested time.

#### B) Generate Meeting Summary (Right Card)
Paste this transcript in the textarea:

```
Alex: Good morning everyone. Let's start with the project updates.

Sarah: The frontend is almost complete. We need to finish the dashboard by Friday.

Alex: Great. What about the backend?

Michael: API endpoints are done. We decided to use PostgreSQL for better performance.

Sarah: I'll coordinate with Michael on the integration. We should have a demo ready by next week.

Alex: Perfect. Action items: Sarah will finish the dashboard, Michael will help with integration.
```

Click **"Generate Summary"** button.

**Result:** The AI generates:
- Concise summary of the meeting
- Key decisions made
- Action items with assignees

### Talking Points:
> "The scheduler uses AI to understand natural language requests. You don't need to fill out forms - just say what you want. It also generates meeting summaries automatically, extracting decisions and action items."

---

# 🎤 PRESENTATION SCRIPT

## Opening (30 seconds)
"I'm presenting SYNAPSE, an AI-Powered Organizational Intelligence Platform. It helps organizations understand team dynamics, automate scheduling, and extract insights from communication."

## Dashboard Demo (1 minute)
"The dashboard shows real-time metrics. Here we can see productivity at [X]%, engagement at [Y]%, and burnout risk is [Z]. The sentiment chart shows how team mood has evolved over time."

## Chat Demo (1 minute)
"Our chat system supports real-time messaging. Let me select Sarah Johnson... [select user] You can see our conversation history. Watch as I send a message... [send message] It appears instantly - that's optimistic UI updates."

## Athena Demo (1 minute)
"Athena is our AI analytics engine. It analyzes conversations to extract sentiment, action items, and decisions. Notice how it identified [X] action items from our conversations. This helps managers track what needs to be done."

## Scheduler Demo (2 minutes)
"The scheduler understands natural language. Let me type: 'Book a meeting with Sarah tomorrow at 2pm'... [type and click] The AI parsed my request and found available time slots.

Now let me show meeting summaries. I'll paste this transcript... [paste] and click Generate Summary... [click] See how it extracted the key points, decisions, and action items automatically."

## Closing (30 seconds)
"SYNAPSE combines real-time communication, AI analytics, and intelligent scheduling to help organizations work more effectively. Thank you."

---

# 📝 EXAMPLE INPUTS FOR DEMO

## Scheduler - Meeting Requests
```
Book a meeting with Sarah Johnson tomorrow afternoon
```
```
Schedule a 1 hour project review with Michael Rodriguez next Monday at 10am
```
```
Set up a quick sync with Emily Davis today at 3pm
```

## Scheduler - Meeting Transcripts

### Transcript 1: Project Planning
```
Alex: Welcome everyone. Let's discuss the Q1 roadmap.

Sarah: I think we should prioritize the mobile app feature. Customers have been requesting it.

Michael: Agreed. I can start the backend work next week. We'll need about 3 sprints.

Alex: Good. Let's decide on the tech stack. React Native or Flutter?

Sarah: I vote for React Native. We have more experience with it.

Michael: Same here. Decision made - we'll use React Native.

Alex: Perfect. Michael, you'll lead the backend. Sarah, you handle the frontend. I'll coordinate with stakeholders.

Sarah: I'll also need design assets from the UX team by Wednesday.

Alex: I'll make sure that happens. Let's reconvene next Friday with progress updates.
```

### Transcript 2: Sprint Review
```
Team Lead: Let's review what we accomplished this sprint.

Developer 1: I completed the authentication module. All tests passing.

Developer 2: The dashboard charts are done. We're using Recharts for visualization.

Designer: UI mockups for the settings page are ready for review.

Team Lead: Great progress! Any blockers?

Developer 1: We need to decide on the notification system architecture.

Team Lead: Let's discuss that tomorrow. Decision: We'll have a tech review meeting at 2pm.

Developer 2: I'll prepare some options to present.

Team Lead: Action items: Dev 1 - document the auth API. Dev 2 - prepare notification options. Designer - finalize settings mockups.
```

---

# ⚠️ TROUBLESHOOTING

## If services don't start:
1. Close all terminal windows
2. Run `SYNAPSE.bat stop` (or just double-click and type `stop`)
3. Wait 5 seconds
4. Run `SYNAPSE.bat` again

## If login fails:
- Make sure you use: `alex.chen@synapse.com` / `demo123`
- Wait for "Demo data ready" message in the terminal

## If analytics shows "No data":
1. The demo data takes a moment to load
2. Refresh the page after 10 seconds
3. Or run `npm run setup:full` in the root directory

## If scheduler fails:
- Demo mode is enabled - it should work without API
- Check that backend terminal shows no errors

---

# 📊 ARCHITECTURE OVERVIEW (For Technical Questions)

```
┌─────────────────────────────────────────────────────────────┐
│                        FRONTEND                             │
│                    Next.js + React                          │
│                    Port: 3001                               │
│  ┌─────────┐  ┌─────────┐  ┌─────────┐  ┌─────────┐       │
│  │Dashboard│  │  Chat   │  │ Athena  │  │Scheduler│       │
│  └────┬────┘  └────┬────┘  └────┬────┘  └────┬────┘       │
└───────┼────────────┼────────────┼────────────┼─────────────┘
        │            │            │            │
        ▼            ▼            ▼            ▼
┌─────────────────────────────────────────────────────────────┐
│                       BACKEND                               │
│                  Node.js + Express                          │
│                     Port: 3000                              │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌──────────┐   │
│  │ Auth API │  │ Messages │  │Analytics │  │Scheduler │   │
│  └────┬─────┘  └────┬─────┘  └────┬─────┘  └────┬─────┘   │
└───────┼─────────────┼─────────────┼─────────────┼──────────┘
        │             │             │             │
        ▼             ▼             ▼             ▼
┌─────────────────────────────────────────────────────────────┐
│                      DATABASE                               │
│                     PostgreSQL                              │
│  ┌──────┐  ┌─────────┐  ┌───────────┐  ┌──────────┐       │
│  │Users │  │Messages │  │Sentiments │  │ActionItems│       │
│  └──────┘  └─────────┘  └───────────┘  └──────────┘       │
└─────────────────────────────────────────────────────────────┘
```

## Tech Stack:
- **Frontend**: Next.js 14, React 18, Tailwind CSS, Shadcn/UI, Framer Motion, Recharts
- **Backend**: Node.js, Express, Socket.IO
- **AI Services**: Google Gemini API (with demo mode fallback)
- **Database**: PostgreSQL with pgvector
- **Cache**: Redis
- **Queue**: RabbitMQ

---

# 🎯 QUICK REFERENCE CARD

| Feature | Where | What to Do |
|---------|-------|-----------|
| Login | `/login` | Email: alex.chen@synapse.com, Pass: demo123 |
| Dashboard | `/dashboard` | View metrics and sentiment trends |
| Chat | `/chat` | Click user → Send message |
| Analytics | `/athena` | View charts and action items |
| Scheduler | `/scheduler` | Type natural language → Click Schedule |
| Summary | `/scheduler` | Paste transcript → Click Generate |

---

**Good luck with your presentation! 🎉**

