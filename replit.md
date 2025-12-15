# CodeDuel - Competitive Programming Platform

## Overview

CodeDuel is a full-stack competitive programming platform that allows users to browse LeetCode-style problems, write code solutions, and execute them in real-time. The platform uses a clean separation between frontend (React/TypeScript) and backend (Python/Flask) that can run independently.

## User Preferences

Preferred communication style: Simple, everyday language.

## Project Structure

```
codeduel/
├── frontend/          # React + TypeScript + Vite frontend (standalone)
│   ├── src/
│   │   ├── components/  # UI components (shadcn/ui)
│   │   ├── pages/       # Page components
│   │   ├── lib/         # Utilities and API client
│   │   └── hooks/       # Custom React hooks
│   ├── .env             # Environment variables
│   ├── package.json     # Frontend dependencies
│   └── vite.config.ts   # Vite configuration
│
├── backend/           # Python Flask API backend (standalone)
│   ├── app.py         # Main Flask application
│   ├── .env           # Environment variables
│   └── requirements.txt # Python dependencies
│
└── README.md          # Setup instructions for VS Code
```

## Running the Application

### For VS Code / Local Development

1. **Backend** (Terminal 1):
   ```bash
   cd backend
   python -m venv venv
   source venv/bin/activate  # Windows: venv\Scripts\activate
   pip install -r requirements.txt
   python app.py
   ```
   Backend runs on: http://localhost:8000

2. **Frontend** (Terminal 2):
   ```bash
   cd frontend
   npm install
   npm run dev
   ```
   Frontend runs on: http://localhost:5173

## System Architecture

### Frontend Architecture

**Technology Stack:**
- **Framework**: React 19 with TypeScript
- **Build Tool**: Vite
- **UI Components**: Radix UI primitives with shadcn/ui components
- **Styling**: TailwindCSS v4 with custom design tokens
- **State Management**: TanStack Query (React Query) for server state
- **Routing**: Wouter (lightweight client-side routing)
- **Code Editor**: Monaco Editor (VSCode's editor component)
- **Animations**: Framer Motion

**Key Pages:**
- Problem List: Browse and filter coding problems
- Problem Solve: Split-panel interface with problem description and code editor
- Leaderboard: User statistics and rankings
- Contest: Upcoming and active coding contests
- Auth: Login/registration flows

### Backend Architecture

**Technology Stack:**
- **Framework**: Flask with Flask-CORS
- **Language**: Python 3.9+

**API Endpoints:**
- `/api/health`: Health check
- `/api/problems`: List problems with filtering
- `/api/problems/:id`: Get problem details
- `/api/daily`: Daily challenge problem
- `/api/contests`: List contests
- `/api/user/:username`: User profile
- `/api/run`: Run code
- `/api/submit`: Submit and execute code
- `/api/auth/register`: Register new user
- `/api/auth/login`: User login
- `/api/assessments`: Create assessment (POST)
- `/api/assessments/:id`: Get assessment details
- `/api/assessments/:id/submit`: Submit solution for assessment
- `/api/assessments/:id/report`: Get candidate report (JSON)
- `/api/assessments/:id/report/download`: Download candidate report as JSON file
- `/api/assessments/recruiter/:id`: Get assessments for recruiter
- `/api/assessments/candidate/:email`: Get assessments for candidate

**Code Execution:**
Uses Piston API for free, secure code execution in multiple languages:
- Python 3, JavaScript, C++, Java, C, Go, Rust, TypeScript

## Environment Variables

### Backend (.env)
| Variable | Default | Description |
|----------|---------|-------------|
| BACKEND_PORT | 8000 | Port for the backend server |
| LEETCODE_API_URL | https://alfa-leetcode-api.onrender.com | LeetCode API endpoint |

### Frontend (.env)
| Variable | Default | Description |
|----------|---------|-------------|
| VITE_API_BASE_URL | http://localhost:8000 | Backend API URL |

## External Dependencies

### Third-Party APIs

**LeetCode API** (`alfa-leetcode-api`):
- Purpose: Fetch coding problems, user profiles, contest data
- Base URL: https://alfa-leetcode-api.onrender.com

**Piston API**:
- Purpose: Free, secure code execution in multiple languages
- Base URL: https://emkc.org/api/v2/piston
