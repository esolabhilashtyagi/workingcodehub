# CodeDuel - Competitive Programming Platform

A full-stack competitive programming platform with React frontend and Python Flask backend.

## Project Structure

```
codeduel/
├── frontend/          # React + TypeScript + Vite frontend
│   ├── src/
│   │   ├── components/  # UI components
│   │   ├── pages/       # Page components
│   │   ├── lib/         # Utilities and API
│   │   └── hooks/       # Custom React hooks
│   ├── .env             # Environment variables
│   ├── package.json
│   └── vite.config.ts
│
├── backend/           # Python Flask API backend
│   ├── app.py         # Main Flask application
│   ├── .env           # Environment variables
│   └── requirements.txt
│
└── README.md
```

## Prerequisites

- **Node.js** (v18 or later)
- **Python** (v3.9 or later)
- **npm** or **yarn**

## Setup Instructions

### 1. Clone/Download the Project

```bash
cd codeduel
```

### 2. Backend Setup

```bash
# Navigate to backend folder
cd backend

# Create virtual environment (recommended)
python -m venv venv

# Activate virtual environment
# On Windows:
venv\Scripts\activate
# On macOS/Linux:
source venv/bin/activate

# Install dependencies
pip install -r requirements.txt

# Copy environment file (optional - defaults work out of box)
cp .env.example .env
```

### 3. Frontend Setup

```bash
# Navigate to frontend folder
cd frontend

# Install dependencies
npm install

# Copy environment file (optional - defaults work out of box)
cp .env.example .env
```

## Running the Application

### Option 1: Run in Two Terminals (Recommended)

#### Terminal 1 - Backend:
```bash
cd backend
# Activate virtual environment if using one
source venv/bin/activate  # or venv\Scripts\activate on Windows
python app.py
```
Backend runs on: http://localhost:8000

#### Terminal 2 - Frontend:
```bash
cd frontend
npm run dev
```
Frontend runs on: http://localhost:5173

### Option 2: VS Code Setup

1. Open the project folder in VS Code
2. Open the integrated terminal (Ctrl+` or Cmd+`)
3. Split the terminal into two panels
4. In the first terminal: `cd backend && python app.py`
5. In the second terminal: `cd frontend && npm run dev`

## VS Code Recommended Extensions

- **Python** - Microsoft
- **Pylance** - Microsoft
- **ES7+ React/Redux/React-Native snippets**
- **Tailwind CSS IntelliSense**
- **TypeScript Importer**

## Environment Variables

### Backend (.env)
| Variable | Default | Description |
|----------|---------|-------------|
| BACKEND_PORT | 8000 | Port for the backend server |
| LEETCODE_API_URL | https://alfa-leetcode-api.onrender.com | LeetCode API endpoint |
| SQLAI_API_KEY | - | SQLAI.ai API key for SQL question generation |
| SQLAI_API_URL | https://api.sqlai.ai | SQLAI.ai API endpoint |

### Frontend (.env)
| Variable | Default | Description |
|----------|---------|-------------|
| VITE_API_BASE_URL | http://localhost:8000 | Backend API URL |

## API Endpoints

| Endpoint | Method | Description |
|----------|--------|-------------|
| /api/health | GET | Health check |
| /api/problems | GET | List problems |
| /api/problems/:id | GET | Get problem details |
| /api/daily | GET | Daily challenge |
| /api/contests | GET | List contests |
| /api/user/:username | GET | User profile |
| /api/run | POST | Run code |
| /api/execute | POST | Execute and check code |
| /api/questions/generate-sql | POST | Generate SQL question with SQLAI.ai |
| /api/questions/:id/explain-sql | POST | Get SQL explanation for question |

## SQLAI.ai Integration

SkillDuel now supports AI-generated SQL interview questions using SQLAI.ai.

### Features
- **Dynamic Question Generation**: Create SQL questions with custom prompts
- **Multiple SQL Engines**: Support for PostgreSQL, MySQL, BigQuery, Snowflake
- **Automatic Solution Generation**: AI generates correct SQL solutions
- **Secure Evaluation**: Backend-only API access prevents cheating
- **SQL Explanations**: Step-by-step explanations for solutions

### Setup
1. Get your SQLAI.ai API key from [sqlai.ai](https://sqlai.ai)
2. Add to `backend/.env`:
```env
SQLAI_API_KEY=your-api-key-here
```

### Usage Examples

**Generate SQL Question:**
```bash
curl -X POST http://localhost:5000/api/questions/generate-sql \
  -H "Content-Type: application/json" \
  -d '{
    "prompt": "Create an intermediate SQL interview question involving JOINs and GROUP BY",
    "engine": "postgres",
    "difficulty": "intermediate"
  }'
```

**Get SQL Explanation:**
```bash
curl -X POST http://localhost:5000/api/questions/{question_id}/explain-sql
```

### Testing
Run the test script to verify integration:
```bash
python test_sqlai.py
```

## Building for Production

### Frontend:
```bash
cd frontend
npm run build
```
Build output will be in `frontend/dist/`

### Backend:
For production, use gunicorn:
```bash
cd backend
pip install gunicorn
gunicorn -w 4 -b 0.0.0.0:8000 app:app
```

## Troubleshooting

### CORS Issues
The backend has CORS enabled by default. If you're running the frontend on a different port, make sure the backend's CORS settings allow your frontend origin.

### Backend not starting
- Ensure Python 3.9+ is installed
- Verify all dependencies are installed: `pip install -r requirements.txt`
- Check if port 8000 is available

### Frontend not connecting to backend
- Ensure backend is running on port 8000
- Check `VITE_API_BASE_URL` in frontend `.env` file
- Restart the frontend dev server after changing `.env`

## License

MIT
