# SkillDuel: Complete Job Profiles & Auto-Execution Guide

## 🎯 ALL 7 JOB PROFILES NOW SUPPORTED

Every question type below includes **automatic dependency installation** and **auto-grading**.

---

## 1️⃣ DSA / CODING PROBLEMS

**Description**: Algorithm & data structure challenges  
**Languages**: Python, JavaScript, C++, Java, C, Go, Rust, TypeScript  
**Auto-Grading**: Test case validation  
**Example**:

```python
# Question: Two Sum
def twoSum(nums, target):
    seen = {}
    for i, num in enumerate(nums):
        complement = target - num
        if complement in seen:
            return [seen[complement], i]
        seen[num] = i
    return []
```

---

## 2️⃣ SQL QUERIES

**Description**: Database optimization & query writing  
**Database**: PostgreSQL  
**Auto-Grading**: Output comparison (exact, row-by-row, columns)  
**Example**:

```sql
-- Question: Find top 5 customers by order count
SELECT customer_id, COUNT(*) as order_count
FROM orders
GROUP BY customer_id
ORDER BY order_count DESC
LIMIT 5
```

---

## 3️⃣ DATA SCIENCE / ML

**Description**: Model building & ML challenges  
**Libraries**: pandas, numpy, scikit-learn, xgboost, tensorflow, pytorch  
**Auto-Grading**: Accuracy/F1 thresholds  
**Auto-Install**: ✅ YES  
**Example**:

```python
import pandas as pd
from sklearn.model_selection import train_test_split
from sklearn.ensemble import RandomForestClassifier
from sklearn.metrics import accuracy_score

# Load & split
df = pd.read_csv('iris.csv')
X, y = df.drop('target', axis=1), df['target']
X_train, X_test, y_train, y_test = train_test_split(X, y)

# Train
model = RandomForestClassifier()
model.fit(X_train, y_train)

# Evaluate
acc = accuracy_score(y_test, model.predict(X_test))
print(f"Accuracy: {acc:.2%}")  # Must be >= 0.85
```

---

## 4️⃣ BACKEND / API DEVELOPMENT ⭐ NEW

**Description**: REST API, service, microservice development  
**Languages**: Python (Flask/Django), Node.js (Express), Java (Spring Boot)  
**Auto-Grading**: Test suite validation  
**Auto-Install**: ✅ YES (auto-installs: flask, requests, express, etc.)  
**Example - Python**:

```python
from flask import Flask, jsonify, request

app = Flask(__name__)

@app.route('/api/users', methods=['GET'])
def get_users():
    return jsonify([
        {'id': 1, 'name': 'John'},
        {'id': 2, 'name': 'Jane'}
    ])

@app.route('/api/users', methods=['POST'])
def create_user():
    data = request.json
    return jsonify({'id': 3, **data}), 201

if __name__ == '__main__':
    app.run(debug=True)
```

**Example - Node.js**:

```javascript
const express = require('express');
const app = express();

app.get('/api/users', (req, res) => {
    res.json([
        { id: 1, name: 'John' },
        { id: 2, name: 'Jane' }
    ]);
});

app.post('/api/users', (req, res) => {
    res.status(201).json({ id: 3, ...req.body });
});

app.listen(3000, () => console.log('Server running'));
```

---

## 5️⃣ FRONTEND / UI COMPONENTS

**Description**: React, Vue, Angular component development  
**Languages**: JavaScript/TypeScript, HTML, CSS  
**Auto-Grading**: Component rendering & interaction tests  
**Example**:

```jsx
import React, { useState } from 'react';

export default function UserProfile({ userId }) {
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);

    React.useEffect(() => {
        fetch(`/api/users/${userId}`)
            .then(r => r.json())
            .then(data => {
                setUser(data);
                setLoading(false);
            });
    }, [userId]);

    if (loading) return <div>Loading...</div>;
    return <div>
        <h1>{user.name}</h1>
        <p>Email: {user.email}</p>
    </div>;
}
```

---

## 6️⃣ AGENT / CHATBOT (LLM-Powered) ⭐ NEW

**Description**: Build intelligent agents, chatbots with tool-calling & memory  
**Frameworks**: LangChain, LlamaIndex, OpenAI API, Anthropic Claude  
**Auto-Grading**: Tool-calling patterns, state management, conversation flow  
**Auto-Install**: ✅ YES (auto-installs: openai, anthropic, langchain, replicate, etc.)  
**Example - LangChain**:

```python
from langchain.chat_models import ChatOpenAI
from langchain.agents import initialize_agent, Tool
from langchain.memory import ConversationBufferMemory
import os

# Setup
llm = ChatOpenAI(api_key=os.getenv('OPENAI_API_KEY'))
memory = ConversationBufferMemory()

# Define tools
def search_database(query):
    """Search customer database"""
    return f"Found customers matching: {query}"

def fetch_order(order_id):
    """Fetch order details"""
    return f"Order {order_id}: Status - Shipped"

tools = [
    Tool(
        name="search_database",
        func=search_database,
        description="Search for customers in database"
    ),
    Tool(
        name="fetch_order",
        func=fetch_order,
        description="Get order details by order ID"
    )
]

# Create agent
agent = initialize_agent(
    tools=tools,
    llm=llm,
    memory=memory,
    verbose=True
)

# Use agent (handles tool-calling automatically)
response = agent.run("What's the status of my order #12345?")
```

**Auto-Evaluation Checks**:
- ✅ Tool-calling pattern detected
- ✅ Memory/state management present
- ✅ Error handling included
- ✅ Conversation history tracked
- ✅ Test cases passing

---

## 7️⃣ MCQ / KNOWLEDGE TESTS

**Description**: Multiple choice questions  
**Auto-Grading**: Direct answer comparison  
**Example**:

```json
{
  "question": "What is the time complexity of binary search?",
  "options": [
    "O(n)",
    "O(log n)",
    "O(n²)",
    "O(1)"
  ],
  "correct_answer": "O(log n)",
  "points": 50
}
```

---

## 📦 Auto-Dependency Installation

When a candidate submits code, SkillDuel **automatically installs** required packages:

### Python
```python
import requests  # → auto-installs 'requests'
import pandas    # → auto-installs 'pandas'
from openai import OpenAI  # → auto-installs 'openai'
```

### Node.js
```javascript
const express = require('express');  // → auto-installs 'express'
const axios = require('axios');      // → auto-installs 'axios'
```

### Supported Auto-Install Packages

**Data Science**:
- pandas, numpy, scipy, scikit-learn, xgboost, tensorflow, pytorch, matplotlib, seaborn

**Backend**:
- requests, flask, django, fastapi, express, axios

**LLM/Agent**:
- openai, anthropic, cohere, langchain, llama-index, replicate, huggingface

---

## 🚀 End-to-End Recruiter Workflow

### 1. Create Backend Question
```json
{
  "type": "backend",
  "title": "Build User Management API",
  "description": "Create REST API with CRUD operations",
  "difficulty": "Medium",
  "points": 150,
  "language": "python",
  "template": "from flask import Flask\napp = Flask(__name__)\n\n# TODO: implement",
  "tests": [
    "GET /users returns list",
    "POST /users/:id creates user",
    "DELETE /users/:id removes user"
  ]
}
```

### 2. Create Agent Question
```json
{
  "type": "agent",
  "title": "Build Customer Support Chatbot",
  "description": "Chatbot with database search & email capabilities",
  "difficulty": "Hard",
  "points": 200,
  "template": "from langchain import ...\n# TODO: implement",
  "test_cases": [
    {
      "input": "What's my order status?",
      "expected_tools": ["search_database", "fetch_order"]
    }
  ]
}
```

### 3. Create Data Science Question
```json
{
  "type": "data_science",
  "title": "Iris Flower Classification",
  "description": "Build classifier with 85%+ accuracy",
  "points": 150,
  "dataset_url": "http://localhost:4002/download/iris.csv",
  "tests": {
    "accuracy": 0.85,
    "f1_score": 0.80
  }
}
```

---

## 🎯 Candidate Submission Flow

```
1. CANDIDATE OPENS QUESTION
   ↓
2. READS TEMPLATE CODE
   ↓
3. WRITES SOLUTION
   - Imports required packages
   - Implements logic
   - ✅ No need to install packages manually
   ↓
4. CLICKS "SUBMIT"
   ↓
5. SKILLDUEL AUTO-EXECUTES:
   a) Detects imports/requires
   b) Auto-installs dependencies (pip/npm)
   c) Runs code in sandbox
   d) Executes test cases
   e) Calculates score
   ↓
6. GETS RESULT:
   ✅ "Accepted - 150/150 points"
   or
   ❌ "Wrong Answer - 45/150 points"
   ↓
7. RECRUITER SEES REPORT:
   - Code submitted
   - Test results
   - Execution time
   - Score
```

---

## ⚙️ Configuration (.env)

```env
# All Services (5 Docker microservices)
MONGODB_URI=mongodb+srv://...              # Data persistence

# Service Endpoints
SQL_EXECUTION_API_URL=http://localhost:4000
DS_EXECUTION_API_URL=http://localhost:4001
DATASET_STORAGE_API_URL=http://localhost:4002
BACKEND_EXECUTION_API_URL=http://localhost:4003  # NEW
AGENT_EXECUTION_API_URL=http://localhost:4004    # NEW

# Thresholds
DS_ACCURACY_THRESHOLD=0.85
DS_F1_THRESHOLD=0.80

# Execution
EXECUTION_TIMEOUT=60
CONTAINER_MEMORY_LIMIT=512
```

---

## 📊 Complete Feature Matrix

| Profile | Type | Language(s) | Auto-Grade | Auto-Install |
|---------|------|-------------|-----------|--------------|
| DSA | dsa | Python, JS, C++, Java, etc | ✅ Yes | ❌ No |
| SQL | sql | SQL | ✅ Yes | N/A |
| Data Science | data_science | Python | ✅ Yes | ✅ Yes |
| **Backend** | backend | Python, Node, Java | ✅ Yes | ✅ Yes |
| **Frontend** | frontend | React, Vue, Angular | ✅ Yes | ✅ Yes |
| **Agent/LLM** | agent | Python | ✅ Yes | ✅ Yes |
| MCQ | mcq | N/A | ✅ Yes | N/A |

---

## 🎓 Real Assessment Example

**Assessment: "Full-Stack Engineer"**

1. **Backend API (150 pts)** - Python REST API
   - Candidates write Flask app
   - Auto-installs flask, requests
   - SkillDuel tests endpoints
   - ✅ Grade: Pass/Fail

2. **Data Science (100 pts)** - ML Model
   - Candidates write scikit-learn classifier
   - Auto-installs sklearn, pandas, numpy
   - SkillDuel checks accuracy >= 0.85
   - ✅ Grade: Pass/Fail

3. **Frontend (100 pts)** - React Component
   - Candidates write React component
   - SkillDuel validates rendering
   - ✅ Grade: Pass/Fail

4. **Agent (150 pts)** - LLM Chatbot
   - Candidates write LangChain agent
   - Auto-installs langchain, openai
   - SkillDuel evaluates tool-calling
   - ✅ Grade: Pass/Fail

**Total: 500 points possible**
**Candidate gets: 400 points (80%)**

---

## ✨ Key Advantages

1. **Zero Setup** - Candidate writes code, system handles installation
2. **Instant Grading** - Auto-evaluated within seconds
3. **All Tech Stacks** - Python, JavaScript, Java, SQL, ML, LLM all supported
4. **Secure Sandboxing** - Each execution isolated with resource limits
5. **Complete Coverage** - 7 job profiles, 30+ question types
6. **Scalable** - Docker microservices support unlimited concurrent evaluations

---

## 🚀 Production Ready

Everything is ready to use:
- ✅ All 7 job profiles
- ✅ Auto-execution
- ✅ Auto-grading
- ✅ Auto-dependency installation
- ✅ Sandboxed execution
- ✅ MongoDB persistence
- ✅ Docker containerization

**Just add MongoDB URI and start assessing!**
