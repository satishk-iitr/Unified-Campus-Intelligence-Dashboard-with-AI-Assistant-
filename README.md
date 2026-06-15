# CampusIQ -- Unified Campus Intelligence Dashboard with AI Assistant

<div align="center">

![Next.js](https://img.shields.io/badge/Next.js_14-black?style=for-the-badge&logo=next.js&logoColor=white)
![FastAPI](https://img.shields.io/badge/FastAPI-009688?style=for-the-badge&logo=fastapi&logoColor=white)
![Python](https://img.shields.io/badge/Python-3776AB?style=for-the-badge&logo=python&logoColor=white)
![React](https://img.shields.io/badge/React-61DAFB?style=for-the-badge&logo=react&logoColor=black)
![Gemini](https://img.shields.io/badge/Gemini_AI-4285F4?style=for-the-badge&logo=google&logoColor=white)
![Vercel](https://img.shields.io/badge/Vercel-000000?style=for-the-badge&logo=vercel&logoColor=white)
![Render](https://img.shields.io/badge/Render-46E3B7?style=for-the-badge&logo=render&logoColor=white)

**A unified web dashboard with an embedded AI assistant that dynamically queries independent MCP (Model Context Protocol) servers for campus data -- library, cafeteria, events, and academics.**

### Live Demo: [https://campus-iq-blond.vercel.app](https://campus-iq-blond.vercel.app)

[Features](#features) . [Architecture](#architecture) . [Tech Stack](#tech-stack) . [Setup](#setup) . [Deployment](#cloud-deployment) . [Project Structure](#project-structure)

</div>

---

## Features

### AI Assistant (CampusAI)
- Natural language queries routed to the right MCP server(s) in real-time
- Multi-server query support (e.g., "What events are today and what's for lunch?")
- Tool call visualization -- see which server was queried and what data was fetched
- Supports **Google Gemini** (gemini-3.5-flash, gemini-2.0-flash-lite, gemini-2.0-flash, gemini-1.5-flash) and **OpenAI** with automatic provider detection
- Multi-model fallback chain for rate limit resilience
- Smart keyword-based fallback mode when no API key is configured

### Library Explorer
- Search books by title, author, or keyword with real-time results
- Filter by genre (Fiction, Science, Technology, History, Philosophy, Mathematics)
- Real-time availability checking with copy counts
- Star ratings and popular books display
- ISBN lookup support

### Cafeteria Menu
- Today's menu with meal type filtering (Breakfast, Lunch, Snacks, Dinner)
- Detailed nutrition information (calories, protein, carbs, fat)
- Dietary labels (Vegetarian, Non-Veg, Vegan) with allergen info
- Meal timing schedule with visual timeline
- Weekly menu browsing

### Campus Events
- Upcoming events with category filtering
- Event categories: Technical, Cultural, Sports, Workshop, Seminar, Hackathon
- Participant counts and registration status
- Club-wise and category-wise event browsing
- Free/paid event indicators

### Academics
- Course catalog with department-wise browsing and search
- Faculty directory with office hours, contact info, and specialization
- Exam schedule with dates, times, duration, and venues
- Academic calendar with important dates and holidays

### Premium UI/UX
- Dark mode-first design with full light mode support
- Glassmorphic cards with backdrop blur effects
- Staggered animations and micro-interactions
- Fully responsive (desktop, tablet, mobile)
- Collapsible sidebar navigation
- Global search bar with smart routing
- Notification center with campus updates
- Theme toggle with persistence

---

## Architecture

```
+-----------------------------------------------------------+
|                   FRONTEND (Next.js 14)                    |
|  +----------+  +----------+  +----------+  +-----------+  |
|  |Dashboard |  | Library  |  |Cafeteria |  |  Events   |  |
|  | Overview |  | Explorer |  |   Menu   |  |   Page    |  |
|  +----+-----+  +----+-----+  +----+-----+  +----+------+  |
|       |              |             |              |         |
|  +----+--------------+-------------+--------------+------+ |
|  |              AI Chat Panel (CampusAI)                 | |
|  |         LLM Function/Tool Calling Engine               | |
|  +------------------------+------------------------------+ |
+---------------------------+--------------------------------+
                            |
              +-------------+-------------+
              |    Next.js API Routes     |
              |   /api/chat (POST)        |
              +-----+---+---+---+---------+
                    |   |   |   |
           +--------+   |   |   +--------+
           |            |   |            |
      +----v----+ +-----v---v-+ +--------v--+ +----------+
      | Library | |Cafeteria  | |  Events   | |Academics |
      |  MCP    | |   MCP     | |   MCP     | |   MCP    |
      | :8001   | |  :8002    | |  :8003    | |  :8004   |
      +----+----+ +----+------+ +-----+-----+ +----+-----+
           |           |              |             |
      +----v----+ +----v------+ +-----v-----+ +----v------+
      |library  | |cafeteria  | | events    | |academics  |
      |.json    | |.json      | | .json     | |.json      |
      +---------+ +-----------+ +-----------+ +-----------+
```

### How It Works

1. **Student asks a question** in the AI chat: *"Is 'Introduction to Algorithms' available?"*
2. **Next.js API Route** sends the query to the LLM (Gemini/OpenAI) with tool definitions
3. **LLM decides** which MCP server(s) to call --> Library MCP Server
4. **API Route executes** the tool call as an HTTP request to the Library MCP server
5. **Library MCP Server** queries its local JSON data and returns structured results
6. **LLM receives** the tool result and generates a natural-language response
7. **Dashboard UI** displays the formatted response with tool call indicators

### MCP Server Endpoints

| Server | Port | Endpoints |
|--------|------|-----------|
| **Library** | 8001 | `search_books`, `check_availability`, `get_popular_books`, `get_book_by_isbn`, `get_books_by_genre` |
| **Cafeteria** | 8002 | `get_todays_menu`, `search_menu_item`, `get_nutrition_info`, `get_meal_timings`, `get_weekly_menu` |
| **Events** | 8003 | `get_upcoming_events`, `search_events`, `get_event_details`, `get_events_by_club`, `get_events_by_category` |
| **Academics** | 8004 | `search_courses`, `get_course_schedule`, `get_faculty_info`, `get_exam_schedule`, `get_academic_calendar`, `get_department_courses` |

---

## Tech Stack

| Layer | Technology | Purpose |
|-------|-----------|---------|
| **Frontend** | Next.js 14 (App Router), React 18 | Server-side rendering, routing, API routes |
| **Styling** | Vanilla CSS with CSS Custom Properties | Design system, theming, responsive layout |
| **Backend / MCP Servers** | Python 3.9+, FastAPI, Uvicorn | Independent microservice data servers |
| **AI Integration** | Google Gemini API (function calling) | Natural language understanding and tool routing |
| **AI Fallback** | OpenAI API / Keyword-based routing | Backup when primary LLM is unavailable |
| **Icons** | Lucide React | Consistent iconography |
| **Data Storage** | JSON files | Structured campus data (no external database) |
| **Frontend Hosting** | Vercel | Serverless deployment with edge network |
| **Backend Hosting** | Render | Python web service hosting |

---

## Setup

### Prerequisites
- **Node.js** 18+ and npm
- **Python** 3.9+
- (Optional) A Gemini or OpenAI API key for the AI assistant

### 1. Clone the Repository
```bash
git clone https://github.com/satishk-iitr/unified-campus-intelligence-dashboard-with-ai-assistant.git
cd unified-campus-intelligence-dashboard-with-ai-assistant
```

### 2. Install Frontend Dependencies
```bash
npm install
```

### 3. Install Backend Dependencies
```bash
cd backend
pip install -r requirements.txt
```

### 4. Configure Environment Variables
```bash
# Copy the example env file
cp .env.example .env.local

# Edit .env.local and add your API key:
# GEMINI_API_KEY=your_key_here
# OR
# OPENAI_API_KEY=your_key_here
```

> **Note:** The AI assistant works without an API key in "fallback mode" -- it uses smart keyword routing to query MCP servers directly. All dashboard pages work independently of the AI.

### 5. Start the Backend MCP Servers
```bash
cd backend
python run_all.py
```
This starts all 4 MCP servers simultaneously:
- Library Server on port 8001
- Cafeteria Server on port 8002
- Events Server on port 8003
- Academics Server on port 8004

### 6. Start the Frontend
```bash
npm run dev
```
Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## Cloud Deployment

### Live Demo

**Frontend:** [https://campus-iq-blond.vercel.app](https://campus-iq-blond.vercel.app)

### Backend on Render (Free Tier)

The backend uses a unified server (`backend/main.py`) that mounts all 4 MCP servers under a single service with path prefixes:
- `/library/tools/...`
- `/cafeteria/tools/...`
- `/events/tools/...`
- `/academics/tools/...`

**Deployment steps:**

1. Push the repository to GitHub
2. Go to [render.com](https://render.com) and create a **New Web Service**
3. Connect your GitHub repo
4. Configure:
   - **Root Directory:** `backend`
   - **Build Command:** `pip install -r requirements.txt`
   - **Start Command:** `uvicorn main:app --host 0.0.0.0 --port $PORT`
5. Deploy and note the URL (e.g., `https://campus-iq-backend.onrender.com`)

### Frontend on Vercel (Free Tier)

1. Go to [vercel.com](https://vercel.com) and import the GitHub repo
2. Set **Environment Variables** in the Vercel dashboard:
   - `GEMINI_API_KEY` = your Gemini API key
   - `NEXT_PUBLIC_API_BASE_URL` = your Render backend URL (e.g., `https://campus-iq-backend.onrender.com`)
3. Deploy

### Environment Variables Reference

| Variable | Required | Description |
|----------|----------|-------------|
| `GEMINI_API_KEY` | Optional | Google Gemini API key for AI chat |
| `OPENAI_API_KEY` | Optional | OpenAI API key (alternative to Gemini) |
| `NEXT_PUBLIC_API_BASE_URL` | For production | Deployed backend URL (Render) |

---

## Project Structure

```
campus-iq/
|-- app/                          # Next.js App Router
|   |-- api/chat/route.js        # AI chat API endpoint (Gemini/OpenAI)
|   |-- dashboard/
|   |   |-- layout.js            # Dashboard layout (sidebar + header)
|   |   |-- page.js              # Main overview dashboard
|   |   |-- library/page.js      # Library explorer
|   |   |-- cafeteria/page.js    # Cafeteria menu
|   |   |-- events/page.js       # Campus events
|   |   +-- academics/page.js    # Academics (courses, faculty, exams)
|   |-- globals.css              # Complete design system (1500+ lines)
|   |-- layout.js                # Root layout with metadata
|   +-- page.js                  # Landing (redirects to /dashboard)
|-- components/
|   |-- Sidebar.js               # Navigation sidebar with collapse
|   |-- Header.js                # Top header with search, notifications, theme
|   +-- ChatPanel.js             # AI chat floating panel
|-- lib/
|   |-- api.js                   # Central API URL configuration
|   +-- aiEngine.js              # LLM tool definitions and execution engine
|-- backend/
|   |-- data/
|   |   |-- library.json         # 50 books catalog
|   |   |-- cafeteria.json       # Weekly menu with nutrition data
|   |   |-- events.json          # 30 campus events
|   |   +-- academics.json       # Courses, faculty, exams, calendar
|   |-- library_server.py        # Library MCP Server (port 8001)
|   |-- cafeteria_server.py      # Cafeteria MCP Server (port 8002)
|   |-- events_server.py         # Events MCP Server (port 8003)
|   |-- academics_server.py      # Academics MCP Server (port 8004)
|   |-- main.py                  # Unified server for production deployment
|   |-- run_all.py               # Launch all 4 servers (local development)
|   |-- Procfile                 # Render deployment config
|   +-- requirements.txt         # Python dependencies
|-- .env.example                 # Environment variables template
|-- vercel.json                  # Vercel deployment config
|-- package.json                 # Node.js dependencies
+-- README.md                    # This file
```

---

## Key Design Decisions

1. **Independent MCP Servers** -- Each campus data source runs as a separate microservice with its own FastAPI server, endpoints, and data. This mirrors real-world campus systems where library, cafeteria, and academic data exist in separate systems.

2. **No Centralized Database** -- Data is fetched live from each MCP server on every request, demonstrating the Model Context Protocol pattern where the AI dynamically discovers and queries available tools.

3. **LLM Tool Calling** -- The AI assistant uses function/tool calling (not prompt engineering) to intelligently route queries. The LLM analyzes the user's natural language input and decides which server(s) to query, what parameters to pass, and how to synthesize the results.

4. **Multi-Model Fallback** -- The system tries multiple Gemini models (3.5-flash, 2.0-flash-lite, 2.0-flash, 1.5-flash) in sequence, automatically switching on rate limits. If all models fail, it falls back to keyword-based routing.

5. **Dark-First Design** -- Premium dark mode by default with full light mode support, using CSS custom properties for seamless theme switching across 50+ design tokens.

6. **Unified Production Server** -- For deployment, all 4 MCP servers are mounted under a single FastAPI app (`main.py`) with path prefixes, allowing a single Render service instead of four.

---

## License

MIT License -- feel free to use this project for your portfolio, learning, or any purpose.

---

<div align="center">
  <p>Built for campus life | CampusIQ 2026</p>
</div>
