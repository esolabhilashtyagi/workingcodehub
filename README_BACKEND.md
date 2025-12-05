# CodeDuel - Backend Setup Guide

## Architecture

This project uses a **dual-server architecture**:
- **Frontend**: React + TypeScript (port 5000) - Vite dev server with HMR
- **Backend**: Python + Flask (port 8000) - REST API for problems and code execution

## Running the Application

### Quick Start (Automatic)

The easiest way is to run both servers together using the provided script:

```bash
./start.sh
```

This will start:
1. Python backend on `http://localhost:8000`
2. Frontend on `http://localhost:5000`

### Manual Start (Separate Terminals)

**Terminal 1 - Backend:**
```bash
cd backend
python app.py
```

**Terminal 2 - Frontend:**
```bash
npm run dev
```

## Environment Configuration

### MongoDB Connection

Create a `.env` file in the project root or set environment variables:

```bash
# Your MongoDB connection string
MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/
DATABASE_NAME=codeduel
```

The backend will fall back to in-memory storage if MongoDB is not configured.

### Judge0 API (Optional - for real code execution)

1. Sign up at [RapidAPI Judge0](https://rapidapi.com/judge0-official/api/judge0-ce)
2. Get your API key
3. Add to environment:

```bash
JUDGE0_API_KEY=your_rapidapi_key_here
JUDGE0_API_URL=https://judge0-ce.p.rapidapi.com
```

Without Judge0, the backend will use mock execution (random pass/fail for testing UI).

## API Endpoints

### Problems
- `GET /api/health` - Health check
- `GET /api/problems` - List all problems
- `GET /api/problems/:id` - Get specific problem

### Code Execution
- `POST /api/execute` - Execute code against test cases
  ```json
  {
    "problemId": "two-sum",
    "language": "python",
    "code": "class Solution:\n    def twoSum(...)..."
  }
  ```

## Supported Languages

- Python 3
- JavaScript (Node.js)
- C++ (GCC)

## Database Schema

Problems are stored in MongoDB with the following structure:

```javascript
{
  id: "two-sum",
  title: "Two Sum",
  difficulty: "Easy",
  description: "...",
  examples: [...],
  constraints: [...],
  testCases: [
    { input: "...", output: "..." }
  ]
}
```

## Troubleshooting

**Backend not responding:**
- Check if port 8000 is available: `lsof -i :8000`
- View backend logs for errors
- Verify Python packages installed: `pip list`

**Frontend can't connect to backend:**
- Ensure CORS is enabled (already configured in Flask)
- Check `client/src/lib/api.ts` has correct API_BASE URL
- Frontend falls back to mock data if backend unavailable

**Code execution fails:**
- If using Judge0: verify API key is correct
- Check Judge0 API quota/limits
- Mock execution will work without Judge0 for UI testing
