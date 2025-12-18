# SQL & Data Science Questions Handler Guide

## Overview

SkillDuel has a modular architecture for handling different question types:

```
Question Type → Handler → External Service → Result
   ├─ DSA         → Piston API        ✅ Working
   ├─ MCQ         → Direct Eval       ✅ Working  
   ├─ SQL         → Your SQL Service  🔧 Ready to add
   ├─ Data Science → Your DS Service  🔧 Ready to add
   └─ Backend/Frontend → Queued        📋 Planned
```

## Environment Variables

Add these to `.env` to enable SQL and Data Science evaluation:

```env
# SQL Execution Service
SQL_EXECUTION_API_URL=https://your-sql-service.com

# Data Science/ML Execution Service  
DS_EXECUTION_API_URL=https://your-ds-service.com

# Optional: Dataset Storage Service
DATASET_STORAGE_API_URL=https://your-storage.com
```

**Without these URLs**: Questions will show "Submitted" (no auto-evaluation)
**With URLs**: Questions will be sent to external services for execution and auto-evaluation

## How It Works

### 1. SQL Questions

**Flow:**
```
Candidate writes SQL query
         ↓
Submits answer → Backend receives query
         ↓
Backend checks: Is SQL_EXECUTION_API_URL configured?
         ↓
YES → POST to SQL_EXECUTION_API_URL/execute
         ↓
External service runs query on database
         ↓
Compares output with expected_output
         ↓
Returns: Accepted/Wrong Answer with score
         ↓
NO (not configured) → Returns: Submitted (0 points)
```

**Backend Code:**
```python
def execute_sql_query(query, expected_output=None):
    if not SQL_EXECUTION_API_URL:
        return None, "SQL execution service not configured"
    
    response = requests.post(
        f"{SQL_EXECUTION_API_URL}/execute",
        json={"query": query, "expected_output": expected_output},
        timeout=30
    )
    return result.get('output'), result.get('error')
```

**What Your SQL Service Should Accept:**
```json
POST /execute
{
  "query": "SELECT * FROM users WHERE age > 18",
  "expected_output": [
    {"id": 1, "name": "John", "age": 25},
    {"id": 2, "name": "Jane", "age": 30}
  ]
}
```

**What Your SQL Service Should Return:**
```json
{
  "output": [
    {"id": 1, "name": "John", "age": 25},
    {"id": 2, "name": "Jane", "age": 30}
  ],
  "error": null,
  "execution_time_ms": 45,
  "correct": true
}
```

### 2. Data Science Questions

**Flow:**
```
Candidate writes Python code
         ↓
Submits → Backend receives code
         ↓
Backend checks: Is DS_EXECUTION_API_URL configured?
         ↓
YES → POST to DS_EXECUTION_API_URL/execute
         ↓
External service runs Python code
         ↓
Loads dataset (from dataset_url if provided)
         ↓
Evaluates metrics (accuracy, F1, RMSE, etc)
         ↓
Returns: Accepted/Wrong Answer with score
         ↓
NO (not configured) → Returns: Submitted (0 points)
```

**Backend Code:**
```python
def execute_ds_code(code, dataset_url=None):
    if not DS_EXECUTION_API_URL:
        return None, "Data Science service not configured"
    
    response = requests.post(
        f"{DS_EXECUTION_API_URL}/execute",
        json={"code": code, "dataset_url": dataset_url},
        timeout=60
    )
    return result.get('output'), result.get('error')
```

**What Your DS Service Should Accept:**
```json
POST /execute
{
  "code": "import pandas as pd\nfrom sklearn.model_selection import train_test_split\n...",
  "dataset_url": "https://storage.com/iris.csv"
}
```

**What Your DS Service Should Return:**
```json
{
  "output": {
    "accuracy": 0.95,
    "f1_score": 0.93,
    "precision": 0.94,
    "recall": 0.92,
    "metrics": {...}
  },
  "error": null,
  "execution_time_ms": 2500,
  "correct": true
}
```

## Example: Setting Up SQL Service

### Option 1: Use a Cloud Service
- **pgAdmin** (PostgreSQL)
- **SQL Server Azure**
- **Google Cloud SQL**

### Option 2: Build Your Own Simple Service

**Python Flask example:**
```python
from flask import Flask, request, jsonify
import psycopg2

app = Flask(__name__)

@app.route('/execute', methods=['POST'])
def execute_sql():
    data = request.json
    query = data.get('query')
    expected = data.get('expected_output')
    
    try:
        conn = psycopg2.connect("dbname=assessments user=admin password=xxx")
        cur = conn.cursor()
        cur.execute(query)
        output = cur.fetchall()
        conn.close()
        
        # Compare with expected
        correct = output == expected
        
        return jsonify({
            "output": output,
            "error": None,
            "correct": correct
        })
    except Exception as e:
        return jsonify({
            "output": None,
            "error": str(e),
            "correct": False
        }), 500
```

## Example: Setting Up Data Science Service

**Python Flask example:**
```python
from flask import Flask, request, jsonify
import pandas as pd
from sklearn.ensemble import RandomForestClassifier
from sklearn.metrics import accuracy_score, f1_score

app = Flask(__name__)

@app.route('/execute', methods=['POST'])
def execute_ds():
    data = request.json
    code = data.get('code')
    dataset_url = data.get('dataset_url')
    
    try:
        # Load dataset
        if dataset_url:
            df = pd.read_csv(dataset_url)
        
        # Execute user code in sandboxed environment
        namespace = {'pd': pd, 'df': df}
        exec(code, namespace)
        
        # Extract results
        model = namespace.get('model')
        y_pred = namespace.get('y_pred')
        y_true = namespace.get('y_true')
        
        # Calculate metrics
        metrics = {
            'accuracy': accuracy_score(y_true, y_pred),
            'f1_score': f1_score(y_true, y_pred, average='weighted')
        }
        
        return jsonify({
            "output": metrics,
            "error": None,
            "correct": metrics['accuracy'] >= 0.85
        })
    except Exception as e:
        return jsonify({
            "output": None,
            "error": str(e),
            "correct": False
        }), 500
```

## Step-by-Step Setup

1. **Deploy Your SQL Service**
   - Get a URL (e.g., `https://sql-runner.yoursite.com`)
   - Test endpoint: `POST /execute` accepts query + expected output

2. **Deploy Your DS Service**
   - Get a URL (e.g., `https://ds-runner.yoursite.com`)
   - Test endpoint: `POST /execute` accepts code + dataset URL

3. **Update `.env` in SkillDuel**
   ```env
   SQL_EXECUTION_API_URL=https://sql-runner.yoursite.com
   DS_EXECUTION_API_URL=https://ds-runner.yoursite.com
   ```

4. **Restart SkillDuel**
   ```bash
   npm run dev
   ```

5. **Check Logs**
   ```
   ✓ SQL Execution API: https://sql-runner.yoursite.com
   ✓ Data Science Execution API: https://ds-runner.yoursite.com
   ```

6. **Create a Question**
   - Type: SQL or Data Science
   - Add dataset URL (for DS)
   - Add expected output (for SQL)

7. **Test**
   - Create assessment with the question
   - Candidate submits → Auto-evaluated!

## Auto-Evaluation Logic

**SQL:**
```
Query Execution → Output matches expected? → Points awarded
                 → Yes → Accepted (100 points)
                 → No  → Wrong Answer (0 points)
                 → Error → Runtime Error (0 points)
```

**Data Science:**
```
Code Execution → Metrics calculated → Meets thresholds?
               → Yes → Accepted (100 points)
               → No  → Wrong Answer (0 points)
               → Error → Runtime Error (0 points)
```

## Security Best Practices

⚠️ **Important for SQL Service:**
- Run in isolated containers
- Use read-only database users
- Timeout queries after 30 seconds
- Log all queries for audit trail
- Rate limit per candidate

⚠️ **Important for DS Service:**
- Sandbox Python execution (use Docker)
- Timeout code after 60 seconds
- Prevent file system access
- Prevent network access (offline only)
- Validate datasets before loading
- Log all executions

## Testing

**Test SQL Endpoint:**
```bash
curl -X POST http://localhost:5000/api/assessments/{id}/submit \
  -H "Content-Type: application/json" \
  -d '{
    "questionId": "sql-q1",
    "candidateId": "user123",
    "answer": {
      "type": "sql",
      "query": "SELECT * FROM users WHERE age > 18"
    },
    "timeSpent": 300
  }'
```

**Response (with SQL service running):**
```json
{
  "id": "sub123",
  "status": "Accepted",
  "score": 100
}
```

## FAQ

**Q: What if I don't add SQL_EXECUTION_API_URL?**
A: SQL questions show as "Submitted" with 0 points. Still work, just not auto-evaluated.

**Q: Can I use multiple SQL services?**
A: Yes, add custom endpoints for different database types.

**Q: How long should code execution timeout?**
A: 30 seconds for SQL, 60 seconds for Data Science to prevent infinite loops.

**Q: Can I grade Data Science by metrics threshold?**
A: Yes! Set `correct: true` if accuracy ≥ 0.85, F1 ≥ 0.80, etc.

**Q: Is code execution sandboxed?**
A: Only if YOUR external service sandboxes it. Use Docker or similar.

---

**Next Steps:**
1. Deploy SQL execution service
2. Deploy DS execution service
3. Add URLs to `.env`
4. Create assessment questions
5. Test with candidates!
