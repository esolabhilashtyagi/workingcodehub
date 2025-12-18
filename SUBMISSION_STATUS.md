# SkillDuel - Complete Job Profiles & Auto-Execution Guide

## ✅ All Job Profiles Fully Supported

SkillDuel now supports **7 complete job profile categories** with auto-grading and auto-dependency installation.

### 1️⃣ **DSA/Coding** (Easy, Medium, Hard)
- **Language**: Python, JavaScript, C++, Java, C, Go, Rust, TypeScript
- **Auto-Exec**: Piston API (10+ languages)
- **Grading**: Test case validation
- **Package Install**: Auto (via requirements/package files)

### 2️⃣ **SQL** 
- **Database**: PostgreSQL (isolated per question)
- **Auto-Exec**: SQL service (port 4000)
- **Grading**: Output comparison (exact, row-by-row, or columns)
- **Features**: Schema setup, seed data, performance analysis

### 3️⃣ **Data Science / ML**
- **Libraries**: pandas, numpy, scikit-learn, xgboost, tensorflow, pytorch, matplotlib, seaborn
- **Auto-Exec**: DS service (port 4001)
- **Grading**: Accuracy/F1 thresholds (configurable)
- **Features**: Dataset loading, metric extraction, model validation

### 4️⃣ **Backend / API**
- **Languages**: Python, Node.js, Java
- **Auto-Exec**: Backend service (port 4003)
- **Grading**: Test suite validation
- **Auto-Install**: ✅ YES
  - Python: `pip install` detected imports
  - Node.js: `npm install` detected packages
  - Java: Compile & run

### 5️⃣ **Frontend / UI**
- **Framework**: React, Vue, Angular, Vanilla JS
- **Auto-Exec**: Browser sandbox
- **Grading**: UI test cases
- **Features**: Component validation, styling verification

### 6️⃣ **Agent / Chatbot** (NEW!)
- **Frameworks**: LangChain, LlamaIndex, OpenAI API, Anthropic
- **Auto-Exec**: Agent service (port 4004)
- **Grading**: Tool-calling, state management, conversation flow
- **Auto-Install**: ✅ YES - Installs:
  - openai, anthropic, cohere, langchain, llama-index, replicate
  - requests, httpx, aiohttp, pandas, numpy

### 7️⃣ **DevOps / Infrastructure**
- **Languages**: Python, Bash, YAML
- **Auto-Exec**: Infrastructure service
- **Grading**: Deployment validation
- **Features**: Terraform, Docker, Kubernetes scripts

---

## 🚀 Recruiter: How to Create Questions

### Step 1: Register as Recruiter
```
URL: http://localhost:5000/auth
Role: Recruiter
Email: your@email.com
Password: secure_password
```

### Step 2: Create Question for Any Job Profile

**Example 1: Backend Question (Python)**
```json
{
  "type": "backend",
  "job_profile": "backend",
  "title": "Build REST API",
  "description": "Create a Flask API with user endpoints",
  "difficulty": "Medium",
  "points": 150,
  "language": "python",
  "template_code": "from flask import Flask\napp = Flask(__name__)\n\n# TODO: Implement user endpoints",
  "tests": [
    "GET /users returns list",
    "POST /users creates user",
    "DELETE /users/:id removes user"
  ]
}
```

**Example 2: Agent Question (LLM)**
```json
{
  "type": "agent",
  "job_profile": "backend",
  "title": "Build LLM-Powered Customer Support Agent",
  "description": "Create a chatbot with memory and tool-calling",
  "difficulty": "Hard",
  "points": 200,
  "template_code": "from langchain import ...\n# TODO: Implement agent",
  "test_cases": [
    {
      "input": "What is my order status?",
      "expected_tool_calls": ["search_database", "fetch_data"]
    }
  ],
  "expected_behaviors": [
    "tool_calling",
    "memory_retention",
    "error_handling"
  ]
}
```

**Example 3: Data Science Question**
```json
{
  "type": "data_science",
  "job_profile": "data_science",
  "title": "Build Iris Classifier",
  "description": "Achieve 85%+ accuracy on iris dataset",
  "difficulty": "Medium",
  "points": 150,
  "dataset_url": "http://localhost:4002/download/iris.csv",
  "template_code": "import pandas as pd\nimport numpy as np\nfrom sklearn.model_selection import train_test_split\n# TODO: Implement classifier",
  "expected_metrics": {
    "accuracy": 0.85,
    "f1_score": 0.80
  }
}
```

---

## 👨‍💻 Candidate: How to Solve Questions

### Step 1: Register as Candidate
```
URL: http://localhost:5000/auth
Role: Candidate
Email: candidate@email.com
Password: secure_password
```

### Step 2: Take Assessment
- Click "Take Assessment"
- Select questions
- Click on a question

### Step 3: Write & Run Code

**Backend Example (Python):**
```python
from flask import Flask, jsonify

app = Flask(__name__)

@app.route('/users', methods=['GET'])
def get_users():
    return jsonify([
        {'id': 1, 'name': 'John'},
        {'id': 2, 'name': 'Jane'}
    ])

@app.route('/users', methods=['POST'])
def create_user():
    return jsonify({'success': True}), 201

if __name__ == '__main__':
    app.run(debug=True)
```

**Agent Example (LLM-Powered):**
```python
from langchain.chat_models import ChatOpenAI
from langchain.agents import initialize_agent, Tool
from langchain.memory import ConversationBufferMemory

llm = ChatOpenAI(api_key='your-key')
memory = ConversationBufferMemory()

tools = [
    Tool(name="search_database", func=lambda q: f"Found: {q}"),
    Tool(name="fetch_data", func=lambda id: f"Data: {id}")
]

agent = initialize_agent(
    tools=tools,
    llm=llm,
    memory=memory,
    verbose=True
)

# Agent handles tool-calling, conversation flow, etc.
```

**Data Science Example:**
```python
import pandas as pd
from sklearn.model_selection import train_test_split
from sklearn.ensemble import RandomForestClassifier
from sklearn.metrics import accuracy_score

# Load dataset
df = pd.read_csv('iris.csv')

# Split data
X = df.drop('target', axis=1)
y = df['target']
X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2)

# Train model
model = RandomForestClassifier()
model.fit(X_train, y_train)

# Evaluate
predictions = model.predict(X_test)
accuracy = accuracy_score(y_test, predictions)
print(f"Accuracy: {accuracy}")
```

### Step 4: Submit & Get Auto-Graded

**Backend Auto-Execution:**
1. SkillDuel sends code to Backend service
2. Service auto-installs dependencies (`pip install requests`, etc.)
3. Runs code with timeouts
4. Validates test cases
5. Returns: ✅ Accepted or ❌ Wrong Answer

**Data Science Auto-Execution:**
1. SkillDuel sends code + dataset to DS service
2. Service auto-installs libraries (scikit-learn, pandas, etc.)
3. Runs code
4. Extracts metrics (accuracy, F1, precision, recall)
5. Compares with thresholds (.env config)
6. Returns: ✅ Accepted or ❌ Wrong Answer

**Agent Auto-Execution:**
1. SkillDuel sends code to Agent service
2. Service auto-installs LLM packages (openai, langchain, etc.)
3. Analyzes code for:
   - Tool-calling patterns
   - State management
   - Error handling
   - Conversation history
4. Runs test cases
5. Returns: ✅ Accepted or ❌ Wrong Answer + Score

---

## ⚙️ Environment Variables for All Services

```env
# Required: MongoDB for data persistence
MONGODB_URI=mongodb+srv://user:pass@cluster.net/skillduel

# SQL Service (Port 4000)
SQL_EXECUTION_API_URL=http://localhost:4000
SQL_DB_HOST=localhost
SQL_DB_USER=postgres
SQL_DB_PASSWORD=postgres_password

# Data Science Service (Port 4001)
DS_EXECUTION_API_URL=http://localhost:4001
DS_ACCURACY_THRESHOLD=0.85
DS_F1_THRESHOLD=0.80

# Dataset Storage (Port 4002)
DATASET_STORAGE_API_URL=http://localhost:4002
DATASET_STORAGE_PATH=./datasets

# Backend Execution (Port 4003) - AUTO-INSTALLS
BACKEND_EXECUTION_API_URL=http://localhost:4003

# Agent/Chatbot Execution (Port 4004) - AUTO-INSTALLS
AGENT_EXECUTION_API_URL=http://localhost:4004
AGENT_TOOL_CALLING_ENABLED=true
AGENT_STATE_MANAGEMENT_ENABLED=true
AGENT_CONVERSATION_HISTORY_ENABLED=true

# Piston API (for DSA/Coding questions)
PISTON_API_URL=https://emkc.org/api/v2/piston
```

---

## 🐳 Docker Services

```bash
# Start all services
docker-compose up -d

# Services running on:
# - SQL: http://localhost:4000/health
# - DS: http://localhost:4001/health
# - Dataset Storage: http://localhost:4002/health
# - Backend: http://localhost:4003/health
# - Agent: http://localhost:4004/health

# Check logs
docker-compose logs -f [service-name]

# Stop all
docker-compose down
```

---

## 🎯 Complete Question Types Summary

| Job Profile | Type | Language(s) | Auto-Grade | Auto-Install |
|---|---|---|---|---|
| **DSA** | dsa | Python, JS, C++, Java, etc | ✅ Yes | ❌ Manual |
| **SQL** | sql | SQL | ✅ Yes | N/A |
| **Data Science** | data_science | Python | ✅ Yes | ✅ Yes |
| **Backend** | backend | Python, Node, Java | ✅ Yes | ✅ Yes |
| **Frontend** | frontend | React, Vue, Angular | ✅ Yes | ✅ Yes |
| **Agent/LLM** | agent | Python | ✅ Yes | ✅ Yes |
| **MCQ** | mcq | N/A | ✅ Yes | N/A |

---

## 🔄 Full End-to-End Flow

```
1. RECRUITER CREATES QUESTION
   ├─ Title: "Build Python REST API"
   ├─ Type: Backend
   ├─ Language: Python
   ├─ Template code provided
   └─ Tests defined

2. CANDIDATE TAKES ASSESSMENT
   ├─ Opens browser
   ├─ Sees question + template
   └─ Writes solution code

3. CANDIDATE SUBMITS
   ├─ Code → Backend Service
   ├─ Service auto-installs dependencies
   ├─ Service runs code with tests
   └─ Service returns result

4. SKILLDUEL AUTO-GRADES
   ├─ Evaluates against test cases
   ├─ Calculates score
   ├─ Stores result in MongoDB
   └─ Returns feedback

5. RECRUITER VIEWS REPORT
   ├─ All submissions
   ├─ Scores & metrics
   ├─ Pass/fail status
   └─ Export as JSON
```

---

## 📊 Supported Technologies

### Backend
- Python: Flask, Django, FastAPI
- Node.js: Express, Fastify
- Java: Spring Boot

### Data Science
- pandas, numpy, scipy
- scikit-learn, xgboost
- tensorflow, pytorch
- matplotlib, seaborn

### Agent/LLM
- OpenAI (GPT-4, GPT-3.5)
- Anthropic (Claude)
- Cohere
- LangChain
- LlamaIndex

### Frontend
- React, Vue, Angular
- Vanilla JavaScript
- HTML/CSS

### Other
- Docker, Kubernetes
- Terraform
- Bash scripting

---

## ✨ Key Features

✅ **Auto-Dependency Installation**
- Candidate writes `import requests`
- System auto-installs `requests` package
- No manual setup needed

✅ **Multi-Language Support**
- Python, JavaScript, Java, C++, etc.
- Each with proper sandboxing

✅ **Instant Auto-Grading**
- MCQ: Direct comparison
- DSA: Test case validation
- SQL: Query output comparison
- Data Science: Metric thresholds
- Backend: Test suite validation
- Agent: Tool-calling + behavior analysis

✅ **Comprehensive Scoring**
- Points per question
- Partial credit for agents
- Time tracking
- Attempt counting

---

## 🎓 Example Assessment

**Assessment**: "Full-Stack Developer Evaluation"
- Questions:
  1. Backend API (Python) - 100 pts
  2. SQL Optimization - 100 pts
  3. React Component - 100 pts
  4. Agent Chatbot - 150 pts

**Total**: 450 points

**Candidate Flow:**
1. Takes assessment
2. Writes backend API (auto-install dependencies)
3. Writes SQL queries (auto-execute)
4. Writes React component
5. Writes chatbot with LangChain (auto-install)
6. All auto-graded instantly
7. Gets final score & report

**Report Shows:**
- ✅ Backend API: Accepted (100/100)
- ✅ SQL Queries: Accepted (100/100)
- ❌ React Component: Wrong Answer (0/100)
- ✅ Agent Chatbot: Accepted (150/150)
- **Total: 350/450 (77.8%)**

---

## 🚀 Production Ready!

All features implemented:
- ✅ 7 job profiles
- ✅ Auto-execution
- ✅ Auto-grading
- ✅ Auto-dependency installation
- ✅ Multi-language support
- ✅ Sandboxed execution
- ✅ MongoDB persistence
- ✅ Docker containerization
- ✅ Comprehensive scoring

**Ready to:**
- Deploy to production
- Invite recruiters & candidates
- Start running assessments
- Auto-grade all submissions

---

**Start here:** QUICKSTART.md
