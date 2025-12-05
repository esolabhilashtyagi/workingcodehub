from flask import Flask, request, jsonify
from flask_cors import CORS
from pymongo import MongoClient
from dotenv import load_dotenv
import os
import requests
import time
import base64

load_dotenv()

app = Flask(__name__)
CORS(app)

# MongoDB Configuration
MONGODB_URI = os.getenv('MONGODB_URI', 'mongodb://localhost:27017/')
DATABASE_NAME = os.getenv('DATABASE_NAME', 'codeduel')

try:
    client = MongoClient(MONGODB_URI, serverSelectionTimeoutMS=5000)
    db = client[DATABASE_NAME]
    # Test connection
    client.server_info()
    print(f"✓ Connected to MongoDB: {DATABASE_NAME}")
except Exception as e:
    print(f"⚠ MongoDB connection failed: {e}")
    print("Using in-memory storage for now")
    db = None

# Judge0 Configuration
JUDGE0_API_URL = os.getenv('JUDGE0_API_URL', 'https://judge0-ce.p.rapidapi.com')
JUDGE0_API_KEY = os.getenv('JUDGE0_API_KEY', '')

# Language ID mappings for Judge0
LANGUAGE_IDS = {
    'python': 71,      # Python 3.8.1
    'javascript': 63,  # JavaScript (Node.js 12.14.0)
    'cpp': 54          # C++ (GCC 9.2.0)
}

# Sample problems data (will be stored in MongoDB)
SAMPLE_PROBLEMS = [
    {
        "id": "two-sum",
        "title": "Two Sum",
        "difficulty": "Easy",
        "description": "Given an array of integers nums and an integer target, return indices of the two numbers such that they add up to target.\n\nYou may assume that each input would have exactly one solution, and you may not use the same element twice.\n\nYou can return the answer in any order.",
        "examples": [
            {
                "input": "nums = [2,7,11,15], target = 9",
                "output": "[0,1]",
                "explanation": "Because nums[0] + nums[1] == 9, we return [0, 1]."
            },
            {
                "input": "nums = [3,2,4], target = 6",
                "output": "[1,2]"
            }
        ],
        "constraints": [
            "2 <= nums.length <= 104",
            "-109 <= nums[i] <= 109",
            "-109 <= target <= 109",
            "Only one valid answer exists."
        ],
        "testCases": [
            {"input": "[2,7,11,15]\n9", "output": "[0,1]"},
            {"input": "[3,2,4]\n6", "output": "[1,2]"},
            {"input": "[3,3]\n6", "output": "[0,1]"}
        ]
    },
    {
        "id": "reverse-linked-list",
        "title": "Reverse Linked List",
        "difficulty": "Easy",
        "description": "Given the head of a singly linked list, reverse the list, and return the reversed list.",
        "examples": [
            {
                "input": "head = [1,2,3,4,5]",
                "output": "[5,4,3,2,1]"
            }
        ],
        "constraints": [
            "The number of nodes in the list is the range [0, 5000].",
            "-5000 <= Node.val <= 5000"
        ],
        "testCases": [
            {"input": "[1,2,3,4,5]", "output": "[5,4,3,2,1]"},
            {"input": "[1,2]", "output": "[2,1]"}
        ]
    }
]

# Initialize database with sample data if empty
def init_db():
    if db is not None:
        try:
            if db.problems.count_documents({}) == 0:
                db.problems.insert_many(SAMPLE_PROBLEMS)
                print("✓ Sample problems inserted into database")
        except Exception as e:
            print(f"Error initializing database: {e}")

init_db()

@app.route('/api/health', methods=['GET'])
def health():
    return jsonify({
        'status': 'healthy',
        'mongodb': 'connected' if db is not None else 'disconnected',
        'judge0': 'configured' if JUDGE0_API_KEY else 'not configured'
    })

@app.route('/api/problems', methods=['GET'])
def get_problems():
    try:
        if db is not None:
            problems = list(db.problems.find({}, {'_id': 0, 'testCases': 0}))
        else:
            problems = [{k: v for k, v in p.items() if k != 'testCases'} for p in SAMPLE_PROBLEMS]
        return jsonify(problems)
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/api/problems/<problem_id>', methods=['GET'])
def get_problem(problem_id):
    try:
        if db is not None:
            problem = db.problems.find_one({'id': problem_id}, {'_id': 0, 'testCases': 0})
        else:
            problem = next((p for p in SAMPLE_PROBLEMS if p['id'] == problem_id), None)
            if problem:
                problem = {k: v for k, v in problem.items() if k != 'testCases'}
        
        if problem:
            return jsonify(problem)
        return jsonify({'error': 'Problem not found'}), 404
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/api/execute', methods=['POST'])
def execute_code():
    try:
        data = request.json
        problem_id = data.get('problemId')
        language = data.get('language')
        code = data.get('code')

        if not all([problem_id, language, code]):
            return jsonify({'error': 'Missing required fields'}), 400

        # Get problem test cases
        if db is not None:
            problem = db.problems.find_one({'id': problem_id})
        else:
            problem = next((p for p in SAMPLE_PROBLEMS if p['id'] == problem_id), None)

        if not problem:
            return jsonify({'error': 'Problem not found'}), 404

        test_cases = problem.get('testCases', [])
        
        # If Judge0 is configured, use it
        if JUDGE0_API_KEY:
            return execute_with_judge0(code, language, test_cases)
        else:
            # Mock execution for testing
            return mock_execution(test_cases)

    except Exception as e:
        return jsonify({
            'status': 'error',
            'output': f'Execution failed: {str(e)}'
        }), 500

def execute_with_judge0(code, language, test_cases):
    """Execute code using Judge0 API"""
    try:
        language_id = LANGUAGE_IDS.get(language)
        if not language_id:
            return jsonify({'error': 'Unsupported language'}), 400

        headers = {
            'content-type': 'application/json',
            'X-RapidAPI-Key': JUDGE0_API_KEY,
            'X-RapidAPI-Host': 'judge0-ce.p.rapidapi.com'
        }

        results = []
        passed = 0
        last_result = None
        
        for i, test_case in enumerate(test_cases):
            # Create submission
            submission_data = {
                'language_id': language_id,
                'source_code': base64.b64encode(code.encode()).decode(),
                'stdin': base64.b64encode(test_case['input'].encode()).decode(),
                'expected_output': base64.b64encode(test_case['output'].encode()).decode()
            }

            # Submit to Judge0
            response = requests.post(
                f"{JUDGE0_API_URL}/submissions",
                json=submission_data,
                headers=headers,
                params={'base64_encoded': 'true', 'wait': 'true'}
            )

            if response.status_code != 201:
                raise Exception(f"Judge0 submission failed: {response.text}")

            last_result = response.json()
            
            # Check if test passed
            status_id = last_result.get('status', {}).get('id')
            if status_id == 3:  # Accepted
                passed += 1
                results.append({
                    'test': i + 1,
                    'status': 'passed',
                    'input': test_case['input'],
                    'expected': test_case['output'],
                    'output': base64.b64decode(last_result.get('stdout', '')).decode() if last_result.get('stdout') else ''
                })
            else:
                results.append({
                    'test': i + 1,
                    'status': 'failed',
                    'input': test_case['input'],
                    'expected': test_case['output'],
                    'output': base64.b64decode(last_result.get('stdout', '')).decode() if last_result.get('stdout') else '',
                    'error': base64.b64decode(last_result.get('stderr', '')).decode() if last_result.get('stderr') else last_result.get('status', {}).get('description', 'Unknown error')
                })

        if passed == len(test_cases):
            runtime = last_result.get("time", "N/A") if last_result else "N/A"
            memory = last_result.get("memory", "N/A") if last_result else "N/A"
            return jsonify({
                'status': 'success',
                'output': f'Accepted\n\nAll {len(test_cases)} test cases passed!\n\nRuntime: {runtime}s\nMemory: {memory} KB'
            })
        else:
            failed_test = next(r for r in results if r['status'] == 'failed')
            return jsonify({
                'status': 'error',
                'output': f'Wrong Answer\n\nTest Case {failed_test["test"]} Failed\n\nInput: {failed_test["input"]}\nExpected: {failed_test["expected"]}\nGot: {failed_test["output"]}\n\nError: {failed_test.get("error", "Output mismatch")}'
            })

    except Exception as e:
        return jsonify({
            'status': 'error',
            'output': f'Execution error: {str(e)}'
        }), 500

def mock_execution(test_cases):
    """Mock execution for testing when Judge0 is not configured"""
    import random
    
    # Simulate random success/failure
    if random.random() > 0.3:
        return jsonify({
            'status': 'success',
            'output': f'Accepted\n\nAll {len(test_cases)} test cases passed!\n\nRuntime: 45ms\nMemory: 16.2 MB\n\n(Using mock execution - configure Judge0 API for real testing)'
        })
    else:
        test_case = test_cases[0]
        return jsonify({
            'status': 'error',
            'output': f'Wrong Answer\n\nTest Case 1 Failed\n\nInput: {test_case["input"]}\nExpected: {test_case["output"]}\nGot: undefined\n\n(Using mock execution - configure Judge0 API for real testing)'
        })

if __name__ == '__main__':
    port = int(os.getenv('PORT', 8000))
    app.run(host='0.0.0.0', port=port, debug=True)
