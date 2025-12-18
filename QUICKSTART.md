# SkillDuel - Quick Start Guide

## 🚀 Setup in 3 Steps

### Step 1: Set Environment Variables

Add these to your `.env` file:

```env
# DATABASE
MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/skillduel

# SERVICES (using Docker)
SQL_EXECUTION_API_URL=http://localhost:4000
DS_EXECUTION_API_URL=http://localhost:4001
DATASET_STORAGE_API_URL=http://localhost:4002
BACKEND_EXECUTION_API_URL=http://localhost:4003

# SQL DATABASE
SQL_DB_HOST=localhost
SQL_DB_USER=postgres
SQL_DB_PASSWORD=postgres
SQL_DB_NAME=assessments

# DATA SCIENCE THRESHOLDS
DS_ACCURACY_THRESHOLD=0.85
DS_F1_THRESHOLD=0.80
```

### Step 2: Start Docker Services

```bash
docker-compose up -d
```

Verify services running:
```bash
curl http://localhost:4000/health  # SQL
curl http://localhost:4001/health  # Data Science
curl http://localhost:4002/health  # Datasets
curl http://localhost:4003/health  # Backend
```

### Step 3: Start SkillDuel

```bash
npm run dev
# App on http://localhost:5000
```

## 📝 Create Your First Assessment

### 1. Register as Recruiter
- Visit http://localhost:5000/auth
- Register with role "recruiter"
- Email: `recruiter@test.com` / Password: `test123`

### 2. Create SQL Question

**Question Type:** SQL
**Difficulty:** Easy
**Points:** 100

Query: `SELECT * FROM users WHERE age > 18`

Expected Output:
```
[
  {"id": 1, "name": "John", "age": 25},
  {"id": 2, "name": "Jane", "age": 30}
]
```

### 3. Create Data Science Question

**Question Type:** Data Science
**Difficulty:** Medium
**Points:** 100

Code Challenge: Build an Iris classifier with 85%+ accuracy

Dataset: `http://localhost:4002/download/iris.csv`

### 4. Create Assessment

Combine questions → Assign to candidate email → Time limit → Send!

## ✅ How Auto-Evaluation Works

### SQL Questions
```
Candidate writes query 
         ↓
Submits → Backend calls SQL_EXECUTION_API_URL/execute
         ↓
Query runs on PostgreSQL
         ↓
Output compared with expected_output
         ↓
Result: ✓ Accepted or ✗ Wrong Answer
```

### Data Science Questions
```
Candidate writes Python code
         ↓
Submits → Backend calls DS_EXECUTION_API_URL/execute
         ↓
Code runs in sandbox
         ↓
Metrics calculated (accuracy, F1, etc)
         ↓
Check: accuracy >= DS_ACCURACY_THRESHOLD?
         ↓
Result: ✓ Accepted or ✗ Wrong Answer
```

## 🔧 Configuration

| Variable | Purpose | Default |
|---|---|---|
| `SQL_EXECUTION_API_URL` | SQL query runner | http://localhost:4000 |
| `DS_EXECUTION_API_URL` | ML code runner | http://localhost:4001 |
| `DATASET_STORAGE_API_URL` | File storage | http://localhost:4002 |
| `DS_ACCURACY_THRESHOLD` | Min accuracy to pass | 0.85 |
| `DS_F1_THRESHOLD` | Min F1 to pass | 0.80 |

## 🐳 Docker Services

### SQL Service (Port 4000)
- PostgreSQL database
- Auto-execute SQL queries
- Compare outputs with expected results
- Grades: Correct ✓ or Incorrect ✗

### Data Science Service (Port 4001)
- Python 3.11 sandbox
- Libraries: pandas, numpy, scikit-learn, xgboost, tensorflow
- Auto-evaluate ML metrics
- Grades by accuracy/F1 thresholds

### Dataset Storage (Port 4002)
- Upload CSV/JSON files
- Download by URL
- Manage datasets for questions

### Backend Service (Port 4003)
- Execute Node.js, Python, Java code
- Run test suites
- Validate API responses

## 📊 Supported Question Types

| Type | Auto-Grade | How It Works |
|---|---|---|
| DSA | ✅ Yes | Piston API executes code |
| MCQ | ✅ Yes | Direct answer comparison |
| **SQL** | ✅ Yes | PostgreSQL execution |
| **Data Science** | ✅ Yes | Python sandbox + metrics |
| Backend | 📋 Ready | Code + test validation |
| Frontend | 📋 Ready | Browser UI testing |

## ❌ Troubleshooting

**Docker services won't start:**
```bash
docker-compose up -d
docker ps  # Check running containers
```

**SQL service failing:**
```bash
curl http://localhost:4000/health
# Should return: {"status": "healthy", "service": "sql-executor"}
```

**Data Science service failing:**
```bash
curl http://localhost:4001/health
# Should return: {"status": "healthy", "service": "ds-executor"}
```

**MongoDB not connecting:**
- Get free cluster at: https://www.mongodb.com/cloud/atlas
- Update MONGODB_URI in `.env`
- Restart app

## 📚 Full Documentation

- **SQL_AND_DS_GUIDE.md** - Detailed architecture & examples
- **SETUP_GUIDE.md** - Complete platform setup
- **.env.example** - All configuration options

## 🎯 Next Steps

1. ✅ Set `.env` variables (see step 1 above)
2. ✅ Start Docker services
3. ✅ Run `npm run dev`
4. ✅ Create assessment questions
5. ✅ Assign to candidates
6. ✅ View auto-evaluated results!

**Questions?** Check the documentation files or the SETUP_GUIDE.md.
