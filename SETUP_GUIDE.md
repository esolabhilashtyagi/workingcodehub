# SkillDuel Setup Guide

## Current Status

✅ **Application is running and ready for configuration**

The SkillDuel platform is fully functional with:
- React TypeScript frontend with Vite
- Python Flask backend with MongoDB support
- Code execution via Piston API (10+ languages supported)
- Assessment system with candidates and recruiters
- Analytics dashboard
- Report generation and download

## Environment Configuration

### 1. Create Your `.env` File

Copy `.env.example` to `.env` and add your credentials:

```bash
cp .env.example .env
```

### 2. Required Environment Variables

#### MongoDB Database (Required for persistence)
```
MONGODB_URI=mongodb://username:password@host:port/skillduel
```

You can use:
- **Replit's built-in PostgreSQL** (contact Replit for MongoDB alternative)
- **MongoDB Atlas** (free tier available at https://www.mongodb.com/cloud/atlas)
- **Local MongoDB** (for development)

#### Optional External APIs

Add these when ready to extend functionality:

```
# SQL Execution Service (for SQL question evaluation)
SQL_EXECUTION_API_URL=https://your-sql-service.com

# Data Science/ML Execution (for Data Science questions)
DS_EXECUTION_API_URL=https://your-ds-service.com

# Dataset Storage (for uploading/downloading datasets)
DATASET_STORAGE_API_URL=https://your-storage-service.com
```

### 3. Frontend Configuration

Frontend API base URL is configured in `frontend/.env`:
```
VITE_API_BASE_URL=http://localhost:5000
```

Update this for production deployment.

## Key Endpoints

### Authentication
- `POST /api/auth/register` - Register new user (recruiter/candidate)
- `POST /api/auth/login` - User login

### Questions (Recruiter only)
- `GET /api/questions` - List questions with filters
- `POST /api/questions` - Create new question
- `PUT /api/questions/{id}` - Update question
- `DELETE /api/questions/{id}` - Delete question

### Assessments
- `POST /api/assessments` - Create assessment
- `GET /api/assessments/{id}` - Get assessment details
- `GET /api/assessments/recruiter/{id}` - Get recruiter's assessments
- `GET /api/assessments/candidate/{email}` - Get candidate's assessments

### Code Execution
- `POST /api/run` - Run code with input
- `POST /api/submit` - Submit solution

### Reports & Analytics
- `GET /api/assessments/{id}/report` - Get candidate report
- `GET /api/assessments/{id}/report/download` - Download report as JSON
- `GET /api/analytics/{recruiter_id}` - Get recruiter analytics
- `POST /api/assessments/{id}/draft` - Auto-save candidate work
- `POST /api/assessments/{id}/submit` - Submit question answer

## Supported Question Types

1. **DSA/Coding** - Algorithm problems with test cases
2. **SQL** - Database query challenges (ready for SQL execution service)
3. **MCQ** - Multiple choice questions
4. **Data Science** - Python ML/data processing (ready for DS execution service)
5. **Backend** - API development tasks
6. **Frontend** - UI component challenges

## Getting Started

### 1. Start the Application
```bash
npm run dev
# or
bash start.sh
```

App runs on: http://localhost:5000

### 2. Create First Test Users

Register as:
- **Recruiter**: To create assessments and view reports
- **Candidate**: To take assessments

### 3. Create Questions

As a recruiter:
1. Go to /recruiter dashboard
2. Navigate to "Questions" tab
3. Create questions by type
4. Set difficulty, time limits, and points

### 4. Create Assessments

1. Select questions you want to include
2. Add candidate email
3. Set time limit
4. Send to candidate

### 5. Candidate Takes Assessment

1. Go to /candidate dashboard
2. Open assigned assessment
3. Solve each question (code runs via Piston)
4. Submit answers
5. View scores and reports

## Architecture Overview

```
┌─────────────────────────────────────────────────────────┐
│                   Frontend (React + TypeScript)          │
│  ├─ Auth: Login/Register                                │
│  ├─ Recruiter Dashboard: Create assessments              │
│  ├─ Candidate Dashboard: Take assessments                │
│  └─ Problem Solver: Code editor + execution             │
└─────────────────────────────────────────────────────────┘
                           ↕
                    REST API (HTTP)
                           ↕
┌─────────────────────────────────────────────────────────┐
│              Backend (Python Flask)                       │
│  ├─ Auth endpoints (register, login)                     │
│  ├─ Assessment management                                │
│  ├─ Question bank CRUD                                   │
│  ├─ Submission evaluation                                │
│  ├─ Code execution (Piston API)                          │
│  └─ Analytics & reporting                                │
└─────────────────────────────────────────────────────────┘
        ↓                    ↓                    ↓
   MongoDB           Piston API          External Services
   Database          (Code Exec)          (SQL, DS, Storage)
```

## Features Summary

### ✅ Implemented
- User authentication (recruiter/candidate)
- Question creation by type
- Assessment builder
- Timer & auto-save
- Code execution (DSA/Backend/Frontend)
- MCQ evaluation
- Submission history
- Candidate reports
- Analytics dashboard
- Report download (JSON)
- Draft saving

### 🔄 Ready to Configure
- SQL execution service integration
- Data Science/ML execution environment
- Dataset upload/download service

## Troubleshooting

### MongoDB Not Connected?
- Check `MONGODB_URI` in `.env`
- The app works without MongoDB (uses in-memory storage)
- Add MongoDB when ready for persistence

### Code Execution Fails?
- Check Piston API status: https://emkc.org/api/v2/piston/runtimes
- Supported languages: Python 3, JavaScript, C++, Java, Go, Rust

### Frontend not connecting to backend?
- Check `VITE_API_BASE_URL` in `frontend/.env`
- Ensure backend is running on port 5000
- Check browser console for CORS errors

## Next Steps

1. **Add MongoDB**: Update `MONGODB_URI` in `.env` for data persistence
2. **Deploy Assessment Questions**: Create your company's assessment questions
3. **Integrate SQL Service**: Add SQL execution endpoint (optional)
4. **Integrate DS Service**: Add Data Science execution endpoint (optional)
5. **Customize Branding**: Update app title and colors in UI components

## Support

For issues:
1. Check backend logs: `npm run dev` shows Flask debug output
2. Check browser console: Press F12 in browser
3. Verify API connectivity: Visit http://localhost:5000/api/health
