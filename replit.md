# SkillDuel - Unified Tech Hiring Assessment Platform

## Overview

SkillDuel is a real-world hiring assessment platform similar to LeetCode but designed to evaluate candidates for ALL tech roles in one place (DSA, SQL, Data Science, ML, Backend, Frontend). The platform uses a clean separation between frontend (React/TypeScript) and backend (Python/Flask) with MongoDB for data persistence.

## User Preferences

Preferred communication style: Simple, everyday language.

## Target Users

- **Recruiters**: Create and assign assessments with multiple question types
- **Hiring Managers**: View standardized scoring, analytics, and comparison dashboards
- **Candidates**: Take assessments in a familiar LeetCode-like experience

## Project Structure

```
skillduel/
├── frontend/          # React + TypeScript + Vite frontend
│   ├── src/
│   │   ├── components/  # UI components (shadcn/ui)
│   │   ├── pages/       # Page components
│   │   ├── lib/         # Utilities and API client
│   │   └── hooks/       # Custom React hooks
│   ├── package.json     # Frontend dependencies
│   └── vite.config.ts   # Vite configuration
│
├── backend/           # Python Flask API backend
│   ├── app.py         # Main Flask application
│   └── requirements.txt # Python dependencies
│
└── README.md          # Setup instructions
```

## Question Types Supported

1. **DSA Coding Problems**: Algorithm challenges with test cases
2. **SQL Queries**: Database query challenges with isolated environments
3. **MCQ (Multiple Choice)**: Knowledge-based questions with options
4. **Data Science/ML**: Python-based challenges with datasets
5. **Backend Tasks**: API development challenges
6. **Frontend Tasks**: UI component challenges

## Running the Application

### For Replit
The application runs automatically via the `Start application` workflow.

### For Local Development

1. **Backend** (Terminal 1):
   ```bash
   cd backend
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
   Frontend runs on: http://localhost:5000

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
- Recruiter Dashboard: Create assessments, view reports, analytics
- Candidate Dashboard: Take assessments, view progress
- Auth: Login/registration flows

### Backend Architecture

**Technology Stack:**
- **Framework**: Flask with Flask-CORS
- **Language**: Python 3.9+
- **Database**: MongoDB

**API Endpoints:**
- `/api/health`: Health check
- `/api/problems`: List problems with filtering
- `/api/problems/:id`: Get problem details
- `/api/questions`: Question bank management (CRUD)
- `/api/run`: Run code
- `/api/execute`: Submit and execute code
- `/api/auth/register`: Register new user
- `/api/auth/login`: User login
- `/api/assessments`: Create assessment (POST)
- `/api/assessments/:id`: Get assessment details
- `/api/assessments/:id/submit`: Submit solution for assessment
- `/api/assessments/:id/report`: Get candidate report

**Code Execution:**
Uses Piston API for secure code execution in multiple languages:
- Python 3, JavaScript, C++, Java, C, Go, Rust, TypeScript

## Environment Variables

| Variable | Description |
|----------|-------------|
| MONGODB_URI | MongoDB connection string |
| BACKEND_PORT | Port for the backend server (default: 8000) |
| VITE_API_BASE_URL | Backend API URL for frontend |

## Features

### Recruiter Features
- Challenge bank with question types (DSA, SQL, MCQ, Data Science)
- Assessment builder combining multiple question types
- Time limits per question or total assessment
- Analytics dashboard with scores and metrics
- Candidate comparison and ranking
- Export reports as JSON

### Candidate Features
- Unified Monaco IDE with syntax highlighting
- Timer with server-side tracking
- Auto-save drafts
- Test case preview
- Submission history

## External Dependencies

**Piston API**:
- Purpose: Free, secure code execution in multiple languages
- Base URL: https://emkc.org/api/v2/piston

**MongoDB**:
- Purpose: Data persistence for users, questions, assessments, submissions
