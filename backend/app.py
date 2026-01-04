from flask import Flask, request, jsonify, send_from_directory
from flask_cors import CORS
from dotenv import load_dotenv
import os
import requests
import time
from pymongo import MongoClient
from bson import ObjectId
import bcrypt
from datetime import datetime

load_dotenv()

STATIC_FOLDER = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'frontend', 'dist'))
app = Flask(__name__, static_folder=None)
print(f"✓ Static folder: {STATIC_FOLDER}, exists: {os.path.exists(STATIC_FOLDER)}")
CORS(app, resources={r"/api/*": {"origins": "*"}})

LEETCODE_API_URL = os.getenv('LEETCODE_API_URL', 'https://alfa-leetcode-api.onrender.com')
PISTON_API_URL = os.getenv('PISTON_API_URL', 'https://emkc.org/api/v2/piston')
MONGODB_URI = os.getenv('MONGODB_URI')
SQL_EXECUTION_API_URL = os.getenv('SQL_EXECUTION_API_URL')
DS_EXECUTION_API_URL = os.getenv('DS_EXECUTION_API_URL')
DATASET_STORAGE_API_URL = os.getenv('DATASET_STORAGE_API_URL')
AGENT_EXECUTION_API_URL = os.getenv('AGENT_EXECUTION_API_URL')
BACKEND_EXECUTION_API_URL = os.getenv('BACKEND_EXECUTION_API_URL')
SQLAI_API_KEY = os.getenv('SQLAI_API_KEY')
SQLAI_API_URL = os.getenv('SQLAI_API_URL', 'https://api.sqlai.ai')

print(f"✓ LeetCode API URL: {LEETCODE_API_URL}")
print(f"✓ Piston Code Execution API: {PISTON_API_URL}")
print(f"✓ MongoDB connected: {bool(MONGODB_URI)}")
if SQL_EXECUTION_API_URL:
    print(f"✓ SQL Execution API: {SQL_EXECUTION_API_URL}")
if DS_EXECUTION_API_URL:
    print(f"✓ Data Science Execution API: {DS_EXECUTION_API_URL}")
if DATASET_STORAGE_API_URL:
    print(f"✓ Dataset Storage API: {DATASET_STORAGE_API_URL}")
if AGENT_EXECUTION_API_URL:
    print(f"✓ Agent/Chatbot Execution API: {AGENT_EXECUTION_API_URL}")
if BACKEND_EXECUTION_API_URL:
    print(f"✓ Backend Execution API: {BACKEND_EXECUTION_API_URL}")
if SQLAI_API_KEY:
    print(f"✓ SQLAI.ai API: Configured")
else:
    print(f"⚠️  SQLAI.ai API: Not configured (add SQLAI_API_KEY to .env)")

mongo_client = None
db = None

def get_db():
    global mongo_client, db
    if not MONGODB_URI:
        return None
    if db is None:
        mongo_client = MongoClient(MONGODB_URI)
        db = mongo_client.skillduel
    return db

def serialize_doc(doc):
    if doc is None:
        return None
    doc['id'] = str(doc.pop('_id'))
    for key, value in doc.items():
        if isinstance(value, ObjectId):
            doc[key] = str(value)
        if isinstance(value, datetime):
            doc[key] = value.isoformat()
    return doc

if MONGODB_URI:
    try:
        test_db = get_db()
        if test_db is not None:
            test_db.users.create_index('email', unique=True)
            print("✓ MongoDB collections initialized")
    except Exception as e:
        print(f"MongoDB init error: {e}")
else:
    print("✓ Running without MongoDB (optional feature)")

PISTON_LANGUAGES = {
    'python': {'language': 'python', 'version': '3.10.0'},
    'python3': {'language': 'python', 'version': '3.10.0'},
    'javascript': {'language': 'javascript', 'version': '18.15.0'},
    'cpp': {'language': 'c++', 'version': '10.2.0'},
    'c++': {'language': 'c++', 'version': '10.2.0'},
    'java': {'language': 'java', 'version': '15.0.2'},
    'c': {'language': 'c', 'version': '10.2.0'},
    'go': {'language': 'go', 'version': '1.16.2'},
    'rust': {'language': 'rust', 'version': '1.68.2'},
    'typescript': {'language': 'typescript', 'version': '5.0.3'}
}

problems_cache = {'data': None, 'timestamp': 0, 'ttl': 3600}
daily_cache = {'data': None, 'timestamp': 0, 'ttl': 3600}

SAMPLE_PROBLEMS = [
    {'id': 'two-sum', 'title': 'Two Sum', 'difficulty': 'Easy', 'description': '', 'examples': [], 'constraints': [], 'topicTags': ['Array', 'Hash Table'], 'acRate': 56.6, 'frontendQuestionId': '1', 'paidOnly': False},
    {'id': 'add-two-numbers', 'title': 'Add Two Numbers', 'difficulty': 'Medium', 'description': '', 'examples': [], 'constraints': [], 'topicTags': ['Linked List', 'Math'], 'acRate': 47.4, 'frontendQuestionId': '2', 'paidOnly': False},
    {'id': 'longest-substring-without-repeating-characters', 'title': 'Longest Substring Without Repeating Characters', 'difficulty': 'Medium', 'description': '', 'examples': [], 'constraints': [], 'topicTags': ['Hash Table', 'String', 'Sliding Window'], 'acRate': 37.9, 'frontendQuestionId': '3', 'paidOnly': False},
    {'id': 'median-of-two-sorted-arrays', 'title': 'Median of Two Sorted Arrays', 'difficulty': 'Hard', 'description': '', 'examples': [], 'constraints': [], 'topicTags': ['Array', 'Binary Search'], 'acRate': 45.3, 'frontendQuestionId': '4', 'paidOnly': False},
    {'id': 'longest-palindromic-substring', 'title': 'Longest Palindromic Substring', 'difficulty': 'Medium', 'description': '', 'examples': [], 'constraints': [], 'topicTags': ['String', 'Dynamic Programming'], 'acRate': 36.8, 'frontendQuestionId': '5', 'paidOnly': False},
    {'id': 'reverse-integer', 'title': 'Reverse Integer', 'difficulty': 'Medium', 'description': '', 'examples': [], 'constraints': [], 'topicTags': ['Math'], 'acRate': 29.2, 'frontendQuestionId': '7', 'paidOnly': False},
    {'id': 'palindrome-number', 'title': 'Palindrome Number', 'difficulty': 'Easy', 'description': '', 'examples': [], 'constraints': [], 'topicTags': ['Math'], 'acRate': 57.0, 'frontendQuestionId': '9', 'paidOnly': False},
    {'id': 'container-with-most-water', 'title': 'Container With Most Water', 'difficulty': 'Medium', 'description': '', 'examples': [], 'constraints': [], 'topicTags': ['Array', 'Two Pointers', 'Greedy'], 'acRate': 56.7, 'frontendQuestionId': '11', 'paidOnly': False},
    {'id': 'roman-to-integer', 'title': 'Roman to Integer', 'difficulty': 'Easy', 'description': '', 'examples': [], 'constraints': [], 'topicTags': ['Hash Table', 'Math', 'String'], 'acRate': 61.8, 'frontendQuestionId': '13', 'paidOnly': False},
    {'id': 'longest-common-prefix', 'title': 'Longest Common Prefix', 'difficulty': 'Easy', 'description': '', 'examples': [], 'constraints': [], 'topicTags': ['String', 'Trie'], 'acRate': 43.5, 'frontendQuestionId': '14', 'paidOnly': False},
    {'id': '3sum', 'title': '3Sum', 'difficulty': 'Medium', 'description': '', 'examples': [], 'constraints': [], 'topicTags': ['Array', 'Two Pointers', 'Sorting'], 'acRate': 35.4, 'frontendQuestionId': '15', 'paidOnly': False},
    {'id': 'valid-parentheses', 'title': 'Valid Parentheses', 'difficulty': 'Easy', 'description': '', 'examples': [], 'constraints': [], 'topicTags': ['String', 'Stack'], 'acRate': 40.2, 'frontendQuestionId': '20', 'paidOnly': False},
    {'id': 'merge-two-sorted-lists', 'title': 'Merge Two Sorted Lists', 'difficulty': 'Easy', 'description': '', 'examples': [], 'constraints': [], 'topicTags': ['Linked List', 'Recursion'], 'acRate': 64.9, 'frontendQuestionId': '21', 'paidOnly': False},
    {'id': 'remove-duplicates-from-sorted-array', 'title': 'Remove Duplicates from Sorted Array', 'difficulty': 'Easy', 'description': '', 'examples': [], 'constraints': [], 'topicTags': ['Array', 'Two Pointers'], 'acRate': 55.7, 'frontendQuestionId': '26', 'paidOnly': False},
    {'id': 'search-insert-position', 'title': 'Search Insert Position', 'difficulty': 'Easy', 'description': '', 'examples': [], 'constraints': [], 'topicTags': ['Array', 'Binary Search'], 'acRate': 45.8, 'frontendQuestionId': '35', 'paidOnly': False},
    {'id': 'maximum-subarray', 'title': 'Maximum Subarray', 'difficulty': 'Medium', 'description': '', 'examples': [], 'constraints': [], 'topicTags': ['Array', 'Divide and Conquer', 'Dynamic Programming'], 'acRate': 50.8, 'frontendQuestionId': '53', 'paidOnly': False},
    {'id': 'climbing-stairs', 'title': 'Climbing Stairs', 'difficulty': 'Easy', 'description': '', 'examples': [], 'constraints': [], 'topicTags': ['Math', 'Dynamic Programming'], 'acRate': 52.8, 'frontendQuestionId': '70', 'paidOnly': False},
    {'id': 'binary-search', 'title': 'Binary Search', 'difficulty': 'Easy', 'description': '', 'examples': [], 'constraints': [], 'topicTags': ['Array', 'Binary Search'], 'acRate': 58.1, 'frontendQuestionId': '704', 'paidOnly': False},
]

def require_db():
    """Helper to check if DB is available and return error response if not"""
    db = get_db()
    if db is None:
        return None, jsonify({'error': 'Database not available'}), 503
    return db, None, None

@app.route('/api/auth/register', methods=['POST'])
def register():
    try:
        db, err_response, err_code = require_db()
        if err_response:
            return err_response, err_code
        
        data = request.json
        email = data.get('email', '').strip().lower()
        password = data.get('password', '')
        name = data.get('name', '').strip()
        role = data.get('role', 'candidate')
        
        if not email or not password or not name:
            return jsonify({'error': 'Email, password, and name are required'}), 400
        
        if role not in ['recruiter', 'candidate']:
            return jsonify({'error': 'Invalid role'}), 400
        
        password_hash = bcrypt.hashpw(password.encode('utf-8'), bcrypt.gensalt()).decode('utf-8')
        
        if db.users.find_one({'email': email}):
            return jsonify({'error': 'Email already registered'}), 400
        
        user_doc = {
            'email': email,
            'password_hash': password_hash,
            'name': name,
            'role': role,
            'created_at': datetime.utcnow()
        }
        result = db.users.insert_one(user_doc)
        
        return jsonify({
            'user': {
                'id': str(result.inserted_id),
                'email': email,
                'name': name,
                'role': role
            }
        }), 201
    except Exception as e:
        print(f"Registration error: {e}")
        return jsonify({'error': str(e)}), 500

@app.route('/api/auth/login', methods=['POST'])
def login():
    try:
        db, err_response, err_code = require_db()
        if err_response:
            return err_response, err_code
        
        data = request.json
        email = data.get('email', '').strip().lower()
        password = data.get('password', '')
        
        if not email or not password:
            return jsonify({'error': 'Email and password are required'}), 400
        
        user = db.users.find_one({'email': email})
        
        if not user:
            return jsonify({'error': 'Invalid email or password'}), 401
        
        if not bcrypt.checkpw(password.encode('utf-8'), user['password_hash'].encode('utf-8')):
            return jsonify({'error': 'Invalid email or password'}), 401
        
        return jsonify({
            'user': {
                'id': str(user['_id']),
                'email': user['email'],
                'name': user['name'],
                'role': user['role']
            }
        })
    except Exception as e:
        print(f"Login error: {e}")
        return jsonify({'error': str(e)}), 500

@app.route('/api/questions', methods=['GET'])
def get_questions():
    try:
        db, err_response, err_code = require_db()
        if err_response:
            return err_response, err_code
        
        query = {}
        q_type = request.args.get('type')
        difficulty = request.args.get('difficulty')
        category = request.args.get('category')
        created_by = request.args.get('created_by')
        
        if q_type:
            query['type'] = q_type
        if difficulty:
            query['difficulty'] = difficulty
        if category:
            query['category'] = category
        if created_by:
            query['created_by'] = created_by
        
        questions = list(db.questions.find(query))
        
        return jsonify([serialize_doc(q) for q in questions])
    except Exception as e:
        print(f"Get questions error: {e}")
        return jsonify({'error': str(e)}), 500

@app.route('/api/questions', methods=['POST'])
def create_question():
    try:
        db, err_response, err_code = require_db()
        if err_response:
            return err_response, err_code
        
        data = request.json
        
        required = ['type', 'title', 'description', 'difficulty']
        for field in required:
            if not data.get(field):
                return jsonify({'error': f'{field} is required'}), 400
        
        question_doc = {
            'type': data['type'],
            'title': data['title'],
            'description': data['description'],
            'difficulty': data['difficulty'],
            'category': data.get('category', ''),
            'tags': data.get('tags', []),
            'time_limit_minutes': data.get('time_limit_minutes', 30),
            'points': data.get('points', 100),
            'test_cases': data.get('test_cases', []),
            'mcq_options': data.get('mcq_options', []),
            'correct_answer': data.get('correct_answer', ''),
            'starter_code': data.get('starter_code', {}),
            'expected_output': data.get('expected_output', ''),
            'dataset_url': data.get('dataset_url', ''),
            'created_by': data.get('created_by', ''),
            'created_at': datetime.utcnow()
        }
        
        result = db.questions.insert_one(question_doc)
        
        return jsonify({'id': str(result.inserted_id), 'message': 'Question created'}), 201
    except Exception as e:
        print(f"Create question error: {e}")
        return jsonify({'error': str(e)}), 500

@app.route('/api/questions/<question_id>', methods=['GET'])
def get_question(question_id):
    try:
        db, err_response, err_code = require_db()
        if err_response:
            return err_response, err_code
        
        question = db.questions.find_one({'_id': ObjectId(question_id)})
        
        if not question:
            return jsonify({'error': 'Question not found'}), 404
        
        return jsonify(serialize_doc(question))
    except Exception as e:
        print(f"Get question error: {e}")
        return jsonify({'error': str(e)}), 500

@app.route('/api/questions/<question_id>', methods=['PUT'])
def update_question(question_id):
    try:
        db, err_response, err_code = require_db()
        if err_response:
            return err_response, err_code
        
        data = request.json
        
        update_fields = {}
        allowed = ['type', 'title', 'description', 'difficulty', 'category', 'tags', 
                   'time_limit_minutes', 'points', 'test_cases', 'mcq_options', 
                   'correct_answer', 'starter_code', 'expected_output', 'dataset_url']
        
        for field in allowed:
            if field in data:
                update_fields[field] = data[field]
        
        if not update_fields:
            return jsonify({'error': 'No fields to update'}), 400
        
        update_fields['updated_at'] = datetime.utcnow()
        
        result = db.questions.update_one(
            {'_id': ObjectId(question_id)},
            {'$set': update_fields}
        )
        
        if result.matched_count == 0:
            return jsonify({'error': 'Question not found'}), 404
        
        return jsonify({'success': True, 'message': 'Question updated'})
    except Exception as e:
        print(f"Update question error: {e}")
        return jsonify({'error': str(e)}), 500

@app.route('/api/questions/<question_id>', methods=['DELETE'])
def delete_question(question_id):
    try:
        db, err_response, err_code = require_db()
        if err_response:
            return err_response, err_code
        
        result = db.questions.delete_one({'_id': ObjectId(question_id)})
        
        if result.deleted_count == 0:
            return jsonify({'error': 'Question not found'}), 404
        
        return jsonify({'success': True, 'message': 'Question deleted'})
    except Exception as e:
        print(f"Delete question error: {e}")
        return jsonify({'error': str(e)}), 500

@app.route('/api/questions/generate-sql', methods=['POST'])
def generate_sql_question():
    """Generate SQL question using SQLAI.ai and create it in database"""
    try:
        db, err_response, err_code = require_db()
        if err_response:
            return err_response, err_code
        
        data = request.json
        
        # Required fields
        prompt = data.get('prompt', '')
        engine = data.get('engine', 'postgres')
        difficulty = data.get('difficulty', 'intermediate')
        category = data.get('category', 'SQL')
        points = data.get('points', 100)
        created_by = data.get('created_by', 'system')
        
        if not prompt:
            return jsonify({'error': 'Prompt is required'}), 400
        
        # Generate question using SQLAI
        question_result, error = generate_sql_question_with_sqlai(prompt, engine, difficulty)
        if error:
            return jsonify({'error': f'Failed to generate question: {error}'}), 500
        
        # Generate correct SQL solution
        question_text = question_result.get('question', '')
        solution_result, error = generate_sql_solution_with_sqlai(question_text, engine)
        if error:
            return jsonify({'error': f'Failed to generate solution: {error}'}), 500
        
        # Create question document
        question_doc = {
            'type': 'sql',
            'title': question_result.get('title', f'SQL Question - {difficulty.title()}'),
            'description': question_text,
            'difficulty': difficulty,
            'category': category,
            'tags': ['sql', engine, difficulty],
            'time_limit_minutes': 30,
            'points': points,
            'expected_output': solution_result.get('sql', ''),
            'correct_sql': solution_result.get('sql', ''),  # Store the correct SQL
            'sql_engine': engine,
            'sqlai_generated': True,
            'sqlai_prompt': prompt,
            'created_by': created_by,
            'created_at': datetime.utcnow()
        }
        
        result = db.questions.insert_one(question_doc)
        
        return jsonify({
            'id': str(result.inserted_id),
            'question': question_doc,
            'message': 'SQL question generated and created successfully'
        }), 201
        
    except Exception as e:
        print(f"Generate SQL question error: {e}")
        return jsonify({'error': str(e)}), 500

@app.route('/api/questions/<question_id>/explain-sql', methods=['POST'])
def explain_sql_question(question_id):
    """Get SQL explanation for a question's correct answer"""
    try:
        db, err_response, err_code = require_db()
        if err_response:
            return err_response, err_code
        
        # Get question from database
        question = db.questions.find_one({'_id': ObjectId(question_id)})
        if not question:
            return jsonify({'error': 'Question not found'}), 404
        
        if question.get('type') != 'sql':
            return jsonify({'error': 'Question is not a SQL question'}), 400
        
        correct_sql = question.get('correct_sql', '')
        if not correct_sql:
            return jsonify({'error': 'No correct SQL found for this question'}), 400
        
        engine = question.get('sql_engine', 'postgres')
        
        # Get explanation from SQLAI
        explanation_result, error = explain_sql_with_sqlai(correct_sql, engine)
        if error:
            return jsonify({'error': f'Failed to get explanation: {error}'}), 500
        
        return jsonify({
            'question_id': question_id,
            'sql_query': correct_sql,
            'explanation': explanation_result,
            'engine': engine
        }), 200
        
    except Exception as e:
        print(f"Explain SQL question error: {e}")
        return jsonify({'error': str(e)}), 500

@app.route('/api/assessments', methods=['POST'])
def create_assessment():
    try:
        db, err_response, err_code = require_db()
        if err_response:
            return err_response, err_code
        
        data = request.json
        recruiter_id = data.get('recruiterId')
        title = data.get('title', '').strip()
        candidate_email = data.get('candidateEmail', '').strip().lower()
        questions = data.get('questions', [])
        time_limit_minutes = data.get('timeLimitMinutes')
        
        if not recruiter_id or not title or not candidate_email or not questions:
            return jsonify({'error': 'Missing required fields'}), 400
        
        assessment_doc = {
            'title': title,
            'recruiter_id': recruiter_id,
            'candidate_email': candidate_email,
            'status': 'pending',
            'time_limit_minutes': time_limit_minutes,
            'created_at': datetime.utcnow(),
            'questions': [
                {
                    'question_id': q.get('id', ''),
                    'question_type': q.get('type', 'dsa'),
                    'title': q.get('title', ''),
                    'difficulty': q.get('difficulty', 'Medium'),
                    'points': q.get('points', 100)
                } for q in questions
            ]
        }
        
        result = db.assessments.insert_one(assessment_doc)
        
        return jsonify({'id': str(result.inserted_id), 'message': 'Assessment created'}), 201
    except Exception as e:
        print(f"Create assessment error: {e}")
        return jsonify({'error': str(e)}), 500

@app.route('/api/assessments/recruiter/<recruiter_id>', methods=['GET'])
def get_recruiter_assessments(recruiter_id):
    try:
        db, err_response, err_code = require_db()
        if err_response:
            return err_response, err_code
        
        assessments = list(db.assessments.find({'recruiter_id': recruiter_id}))
        
        result = []
        for a in assessments:
            submissions = list(db.submissions.find({'assessment_id': str(a['_id'])}))
            answered = set(s.get('question_id', s.get('problem_id')) for s in submissions if s.get('status') in ['Accepted', 'Submitted'])
            
            result.append({
                'id': str(a['_id']),
                'title': a['title'],
                'candidate_email': a['candidate_email'],
                'status': a['status'],
                'created_at': a['created_at'].isoformat() if isinstance(a['created_at'], datetime) else a['created_at'],
                'question_count': len(a.get('questions', [])),
                'completed_count': len(answered)
            })
        
        return jsonify(result)
    except Exception as e:
        print(f"Get recruiter assessments error: {e}")
        return jsonify({'error': str(e)}), 500

@app.route('/api/assessments/candidate/<email>', methods=['GET'])
def get_candidate_assessments(email):
    try:
        db, err_response, err_code = require_db()
        if err_response:
            return err_response, err_code
        
        assessments = list(db.assessments.find({'candidate_email': {'$regex': f'^{email}$', '$options': 'i'}}))
        
        result = []
        for a in assessments:
            recruiter = None
            if a.get('recruiter_id'):
                try:
                    recruiter = db.users.find_one({'_id': ObjectId(a['recruiter_id'])})
                except:
                    recruiter = db.users.find_one({'_id': a['recruiter_id']})
            
            result.append({
                'id': str(a['_id']),
                'title': a['title'],
                'status': a['status'],
                'created_at': a['created_at'].isoformat() if isinstance(a['created_at'], datetime) else a['created_at'],
                'recruiter_name': recruiter['name'] if recruiter else None,
                'question_count': len(a.get('questions', []))
            })
        
        return jsonify(result)
    except Exception as e:
        print(f"Get candidate assessments error: {e}")
        return jsonify({'error': str(e)}), 500

@app.route('/api/assessments/<assessment_id>', methods=['GET'])
def get_assessment(assessment_id):
    try:
        db, err_response, err_code = require_db()
        if err_response:
            return err_response, err_code
        
        assessment = db.assessments.find_one({'_id': ObjectId(assessment_id)})
        
        if not assessment:
            return jsonify({'error': 'Assessment not found'}), 404
        
        submissions = list(db.submissions.find({'assessment_id': assessment_id}))
        
        result = {
            'id': str(assessment['_id']),
            'title': assessment['title'],
            'recruiter_id': assessment['recruiter_id'],
            'candidate_email': assessment['candidate_email'],
            'status': assessment['status'],
            'time_limit_minutes': assessment.get('time_limit_minutes'),
            'created_at': assessment['created_at'].isoformat() if isinstance(assessment['created_at'], datetime) else assessment['created_at'],
            'questions': assessment.get('questions', []),
            'submissions': [{
                'id': str(s['_id']),
                'question_id': s.get('question_id', s.get('problem_id')),
                'candidate_id': s['candidate_id'],
                'code': s.get('code', ''),
                'language': s.get('language', ''),
                'selected_option': s.get('selected_option', ''),
                'query': s.get('query', ''),
                'status': s['status'],
                'score': s.get('score', 0),
                'time_spent_seconds': s.get('time_spent_seconds', 0),
                'attempts': s.get('attempts', 1),
                'submitted_at': s['submitted_at'].isoformat() if isinstance(s.get('submitted_at'), datetime) else s.get('submitted_at')
            } for s in submissions]
        }
        
        return jsonify(result)
    except Exception as e:
        print(f"Get assessment error: {e}")
        return jsonify({'error': str(e)}), 500

def execute_sql_query(query, expected_output=None):
    """Execute SQL query via external SQL execution service"""
    if not SQL_EXECUTION_API_URL:
        return None, "SQL execution service not configured. Add SQL_EXECUTION_API_URL to .env"
    
    try:
        response = requests.post(
            f"{SQL_EXECUTION_API_URL}/execute",
            json={"query": query, "expected_output": expected_output},
            timeout=30
        )
        if response.status_code == 200:
            result = response.json()
            return result.get('output'), result.get('error')
        else:
            return None, f"SQL execution failed: {response.status_code}"
    except Exception as e:
        return None, str(e)

def generate_sql_question_with_sqlai(prompt, engine="postgres", difficulty="intermediate"):
    """Generate SQL question using SQLAI.ai API"""
    if not SQLAI_API_KEY:
        return None, "SQLAI API key not configured. Add SQLAI_API_KEY to .env"
    
    try:
        response = requests.post(
            f"{SQLAI_API_URL}/generate",
            headers={
                "Authorization": f"Bearer {SQLAI_API_KEY}",
                "Content-Type": "application/json"
            },
            json={
                "prompt": prompt,
                "engine": engine,
                "mode": "textToSQL",
                "difficulty": difficulty
            },
            timeout=30
        )
        
        if response.status_code == 200:
            result = response.json()
            return result, None
        else:
            return None, f"SQLAI API failed: {response.status_code} - {response.text}"
    except Exception as e:
        return None, str(e)

def generate_sql_solution_with_sqlai(question_text, engine="postgres"):
    """Generate correct SQL solution using SQLAI.ai API"""
    if not SQLAI_API_KEY:
        return None, "SQLAI API key not configured. Add SQLAI_API_KEY to .env"
    
    try:
        prompt = f"Write the correct {engine} SQL query to solve this problem: {question_text}"
        
        response = requests.post(
            f"{SQLAI_API_URL}/generate",
            headers={
                "Authorization": f"Bearer {SQLAI_API_KEY}",
                "Content-Type": "application/json"
            },
            json={
                "prompt": prompt,
                "engine": engine,
                "mode": "textToSQL"
            },
            timeout=30
        )
        
        if response.status_code == 200:
            result = response.json()
            return result, None
        else:
            return None, f"SQLAI API failed: {response.status_code} - {response.text}"
    except Exception as e:
        return None, str(e)

def explain_sql_with_sqlai(sql_query, engine="postgres"):
    """Get SQL explanation using SQLAI.ai API"""
    if not SQLAI_API_KEY:
        return None, "SQLAI API key not configured. Add SQLAI_API_KEY to .env"
    
    try:
        response = requests.post(
            f"{SQLAI_API_URL}/explain",
            headers={
                "Authorization": f"Bearer {SQLAI_API_KEY}",
                "Content-Type": "application/json"
            },
            json={
                "query": sql_query,
                "engine": engine,
                "mode": "explainSQL"
            },
            timeout=30
        )
        
        if response.status_code == 200:
            result = response.json()
            return result, None
        else:
            return None, f"SQLAI API failed: {response.status_code} - {response.text}"
    except Exception as e:
        return None, str(e)

def execute_ds_code(code, dataset_url=None):
    """Execute Data Science code via external DS execution service"""
    if not DS_EXECUTION_API_URL:
        return None, "Data Science execution service not configured. Add DS_EXECUTION_API_URL to .env"
    
    try:
        response = requests.post(
            f"{DS_EXECUTION_API_URL}/execute",
            json={"code": code, "dataset_url": dataset_url},
            timeout=60
        )
        if response.status_code == 200:
            result = response.json()
            return result.get('output'), result.get('error')
        else:
            return None, f"DS execution failed: {response.status_code}"
    except Exception as e:
        return None, str(e)

def execute_agent_code(code, job_profile='backend', test_cases=None, expected_behaviors=None):
    """Execute Agent/Chatbot code via external agent execution service"""
    if not AGENT_EXECUTION_API_URL:
        return None, "Agent execution service not configured. Add AGENT_EXECUTION_API_URL to .env"
    
    try:
        response = requests.post(
            f"{AGENT_EXECUTION_API_URL}/execute",
            json={
                "code": code,
                "job_profile": job_profile,
                "test_cases": test_cases or [],
                "expected_behaviors": expected_behaviors or []
            },
            timeout=60
        )
        if response.status_code == 200:
            result = response.json()
            return result.get('output'), result.get('error'), result.get('score', 0), result.get('correct', False)
        else:
            return None, f"Agent execution failed: {response.status_code}", 0, False
    except Exception as e:
        return None, str(e), 0, False

def execute_backend_code(code, language='python', tests=None):
    """Execute Backend code via external backend execution service"""
    if not BACKEND_EXECUTION_API_URL:
        return None, "Backend execution service not configured. Add BACKEND_EXECUTION_API_URL to .env"
    
    try:
        response = requests.post(
            f"{BACKEND_EXECUTION_API_URL}/execute",
            json={
                "code": code,
                "language": language,
                "tests": tests or []
            },
            timeout=30
        )
        if response.status_code == 200:
            result = response.json()
            return result.get('output'), result.get('error'), result.get('correct', False)
        else:
            return None, f"Backend execution failed: {response.status_code}", False
    except Exception as e:
        return None, str(e), False

def evaluate_answer(question_type, answer, question_data=None):
    """Auto-evaluate answers based on question type"""
    if question_type == 'mcq':
        if question_data and question_data.get('correct_answer'):
            is_correct = answer.get('selectedOption') == question_data['correct_answer']
            return 'Accepted' if is_correct else 'Wrong Answer', question_data.get('points', 100) if is_correct else 0
        return 'Submitted', 0
    
    elif question_type == 'sql':
        # Execute SQL via external service if configured
        if SQL_EXECUTION_API_URL:
            query = answer.get('query', '')
            
            # For SQLAI-generated questions, execute both candidate query and correct query, then compare
            if question_data and question_data.get('sqlai_generated'):
                correct_sql = question_data.get('correct_sql', '')
                if correct_sql:
                    # Execute candidate's query
                    candidate_output, candidate_error = execute_sql_query(query)
                    if candidate_error:
                        return 'Runtime Error', 0
                    
                    # Execute correct query
                    correct_output, correct_error = execute_sql_query(correct_sql)
                    if correct_error:
                        print(f"Correct SQL execution error: {correct_error}")
                        # Still evaluate candidate's query if correct query fails
                        return 'Accepted', question_data.get('points', 100) if candidate_output else 0
                    
                    # Compare outputs (normalize for comparison)
                    if candidate_output and correct_output:
                        # Simple comparison: same number of rows and basic structure
                        candidate_rows = len(candidate_output) if isinstance(candidate_output, list) else 0
                        correct_rows = len(correct_output) if isinstance(correct_output, list) else 0
                        
                        if candidate_rows == correct_rows and candidate_rows > 0:
                            return 'Accepted', question_data.get('points', 100)
                        else:
                            return 'Wrong Answer', 0
                    elif candidate_output:
                        return 'Accepted', question_data.get('points', 100)
                    else:
                        return 'Wrong Answer', 0
                else:
                    # Fallback to old method if no correct_sql
                    expected_output = question_data.get('expected_output') if question_data else None
                    output, error = execute_sql_query(query, expected_output)
                    if error:
                        return 'Runtime Error', 0
                    if output:
                        return 'Accepted', question_data.get('points', 100) if question_data else 100
                    return 'Wrong Answer', 0
            else:
                # For manually created SQL questions
                expected_output = question_data.get('expected_output') if question_data else None
                output, error = execute_sql_query(query, expected_output)
                if error:
                    return 'Runtime Error', 0
                if output:
                    return 'Accepted', question_data.get('points', 100) if question_data else 100
                return 'Wrong Answer', 0
        return 'Submitted', 0
    
    elif question_type == 'data_science':
        if DS_EXECUTION_API_URL:
            code = answer.get('code', '')
            dataset_url = question_data.get('dataset_url') if question_data else None
            output, error = execute_ds_code(code, dataset_url)
            if error:
                return 'Runtime Error', 0
            if output:
                return 'Accepted', question_data.get('points', 100) if question_data else 100
            return 'Wrong Answer', 0
        return 'Submitted', 0
    
    elif question_type in ['agent', 'chatbot']:
        if AGENT_EXECUTION_API_URL:
            code = answer.get('code', '')
            job_profile = question_data.get('job_profile', 'backend') if question_data else 'backend'
            test_cases = question_data.get('test_cases', []) if question_data else []
            expected_behaviors = question_data.get('expected_behaviors', []) if question_data else []
            output, error, score, correct = execute_agent_code(code, job_profile, test_cases, expected_behaviors)
            if error:
                return 'Runtime Error', 0
            if correct:
                return 'Accepted', question_data.get('points', 100) if question_data else 100
            return 'Wrong Answer', int(score * (question_data.get('points', 100) if question_data else 100) / 100)
        return 'Submitted', 0
    
    elif question_type == 'backend':
        if BACKEND_EXECUTION_API_URL:
            code = answer.get('code', '')
            language = answer.get('language', 'python')
            tests = question_data.get('tests', []) if question_data else []
            output, error, correct = execute_backend_code(code, language, tests)
            if error:
                return 'Runtime Error', 0
            if correct:
                return 'Accepted', question_data.get('points', 100) if question_data else 100
            return 'Wrong Answer', 0
        return 'Submitted', 0
    
    elif question_type in ['dsa', 'frontend']:
        return 'Submitted', 0
    
    return 'Submitted', 0

@app.route('/api/assessments/<assessment_id>/submit', methods=['POST'])
def submit_solution(assessment_id):
    try:
        db, err_response, err_code = require_db()
        if err_response:
            return err_response, err_code
        
        data = request.json
        question_id = data.get('questionId')
        candidate_id = data.get('candidateId')
        answer = data.get('answer', {})
        time_spent = data.get('timeSpent', 0)
        
        question_type = answer.get('type', 'dsa')
        
        if not question_id or not candidate_id:
            return jsonify({'error': 'Missing required fields'}), 400
        
        assessment = db.assessments.find_one({'_id': ObjectId(assessment_id)})
        if not assessment:
            return jsonify({'error': 'Assessment not found'}), 404
        
        question_data = None
        for q in assessment.get('questions', []):
            if q.get('question_id') == question_id:
                question_data = q
                break
        
        if question_type in ['mcq'] and question_data:
            try:
                full_question = db.questions.find_one({'_id': ObjectId(question_id)})
                if full_question:
                    question_data = {**question_data, **full_question}
            except:
                pass
        
        status, score = evaluate_answer(question_type, answer, question_data)
        
        existing = db.submissions.find_one(
            {'assessment_id': assessment_id, 'question_id': question_id, 'candidate_id': candidate_id},
            sort=[('_id', -1)]
        )
        attempts = (existing.get('attempts', 0) + 1) if existing else 1
        
        submission_doc = {
            'assessment_id': assessment_id,
            'question_id': question_id,
            'candidate_id': candidate_id,
            'question_type': question_type,
            'code': answer.get('code', ''),
            'language': answer.get('language', ''),
            'selected_option': answer.get('selectedOption', ''),
            'query': answer.get('query', ''),
            'status': status,
            'score': score,
            'time_spent_seconds': time_spent,
            'attempts': attempts,
            'submitted_at': datetime.utcnow()
        }
        
        result = db.submissions.insert_one(submission_doc)
        
        total_questions = len(assessment.get('questions', []))
        all_submissions = list(db.submissions.find({'assessment_id': assessment_id}))
        answered_questions = set(s.get('question_id', s.get('problem_id')) for s in all_submissions)
        
        new_status = 'completed' if len(answered_questions) >= total_questions else 'in_progress'
        db.assessments.update_one({'_id': ObjectId(assessment_id)}, {'$set': {'status': new_status}})
        
        return jsonify({
            'id': str(result.inserted_id), 
            'status': status,
            'score': score,
            'message': 'Solution submitted'
        }), 201
    except Exception as e:
        print(f"Submit solution error: {e}")
        return jsonify({'error': str(e)}), 500

@app.route('/api/assessments/<assessment_id>/draft', methods=['POST'])
def save_draft(assessment_id):
    try:
        db, err_response, err_code = require_db()
        if err_response:
            return err_response, err_code
        
        data = request.json
        question_id = data.get('questionId')
        candidate_id = data.get('candidateId')
        draft = data.get('draft', {})
        
        if not question_id or not candidate_id:
            return jsonify({'error': 'Missing required fields'}), 400
        
        db.drafts.update_one(
            {'assessment_id': assessment_id, 'question_id': question_id, 'candidate_id': candidate_id},
            {'$set': {
                'draft': draft,
                'updated_at': datetime.utcnow()
            }},
            upsert=True
        )
        
        return jsonify({'success': True, 'message': 'Draft saved'})
    except Exception as e:
        print(f"Save draft error: {e}")
        return jsonify({'error': str(e)}), 500

@app.route('/api/analytics/<recruiter_id>', methods=['GET'])
def get_analytics(recruiter_id):
    try:
        db, err_response, err_code = require_db()
        if err_response:
            return err_response, err_code
        
        assessments = list(db.assessments.find({'recruiter_id': recruiter_id}))
        
        total_assessments = len(assessments)
        completed = sum(1 for a in assessments if a['status'] == 'completed')
        pending = sum(1 for a in assessments if a['status'] == 'pending')
        in_progress = sum(1 for a in assessments if a['status'] == 'in_progress')
        
        all_submissions = []
        for a in assessments:
            subs = list(db.submissions.find({'assessment_id': str(a['_id'])}))
            all_submissions.extend(subs)
        
        total_submissions = len(all_submissions)
        accepted = sum(1 for s in all_submissions if s.get('status') == 'Accepted')
        
        avg_score = 0
        if all_submissions:
            scores = [s.get('score', 0) for s in all_submissions if s.get('score')]
            avg_score = sum(scores) / len(scores) if scores else 0
        
        type_breakdown = {}
        for s in all_submissions:
            q_type = s.get('question_type', 'dsa')
            if q_type not in type_breakdown:
                type_breakdown[q_type] = {'total': 0, 'accepted': 0}
            type_breakdown[q_type]['total'] += 1
            if s.get('status') == 'Accepted':
                type_breakdown[q_type]['accepted'] += 1
        
        return jsonify({
            'total_assessments': total_assessments,
            'completed': completed,
            'pending': pending,
            'in_progress': in_progress,
            'total_submissions': total_submissions,
            'accepted_submissions': accepted,
            'average_score': round(avg_score, 1),
            'type_breakdown': type_breakdown
        })
    except Exception as e:
        print(f"Get analytics error: {e}")
        return jsonify({'error': str(e)}), 500

def build_candidate_report(assessment_id):
    db = get_db()
    if db is None:
        return None
    
    assessment = db.assessments.find_one({'_id': ObjectId(assessment_id)})
    
    if not assessment:
        return None
    
    recruiter = None
    if assessment.get('recruiter_id'):
        try:
            recruiter = db.users.find_one({'_id': ObjectId(assessment['recruiter_id'])})
        except:
            pass
    
    submissions = list(db.submissions.find({'assessment_id': assessment_id}))
    
    candidate = db.users.find_one({'email': {'$regex': f"^{assessment['candidate_email']}$", '$options': 'i'}})
    
    questions = assessment.get('questions', [])
    total_questions = len(questions)
    
    answered_questions = set()
    for s in submissions:
        q_id = s.get('question_id', s.get('problem_id'))
        if s.get('status') in ['Accepted', 'Submitted']:
            answered_questions.add(q_id)
    
    solved_questions = len(set(
        s.get('question_id', s.get('problem_id')) 
        for s in submissions 
        if s.get('status') == 'Accepted'
    ))
    total_time = sum(s.get('time_spent_seconds', 0) or 0 for s in submissions)
    total_attempts = sum(s.get('attempts', 1) or 1 for s in submissions)
    total_score = sum(s.get('score', 0) or 0 for s in submissions)
    
    question_stats = []
    for q in questions:
        q_id = q.get('question_id', q.get('problem_id', ''))
        q_submissions = [s for s in submissions if s.get('question_id', s.get('problem_id')) == q_id]
        accepted = any(s.get('status') == 'Accepted' for s in q_submissions)
        q_time = sum(s.get('time_spent_seconds', 0) or 0 for s in q_submissions)
        q_attempts = len(q_submissions)
        q_score = max((s.get('score', 0) for s in q_submissions), default=0)
        
        last_sub = None
        if q_submissions:
            last_sub = {
                'id': str(q_submissions[0]['_id']),
                'code': q_submissions[0].get('code', ''),
                'language': q_submissions[0].get('language', ''),
                'selected_option': q_submissions[0].get('selected_option', ''),
                'query': q_submissions[0].get('query', ''),
                'status': q_submissions[0].get('status', ''),
                'score': q_submissions[0].get('score', 0),
                'time_spent_seconds': q_submissions[0].get('time_spent_seconds', 0)
            }
        
        question_stats.append({
            'question_id': q_id,
            'title': q.get('title', q.get('problem_title', '')),
            'type': q.get('question_type', 'dsa'),
            'difficulty': q.get('difficulty', 'Medium'),
            'points': q.get('points', 100),
            'solved': accepted,
            'score': q_score,
            'time_spent_seconds': q_time,
            'attempts': q_attempts,
            'last_submission': last_sub
        })
    
    return {
        'report_generated_at': datetime.utcnow().isoformat(),
        'assessment': {
            'id': str(assessment['_id']),
            'title': assessment['title'],
            'candidate_email': assessment['candidate_email'],
            'status': assessment['status'],
            'created_at': assessment['created_at'].isoformat() if isinstance(assessment['created_at'], datetime) else assessment['created_at'],
            'recruiter_name': recruiter['name'] if recruiter else None,
            'recruiter_email': recruiter['email'] if recruiter else None
        },
        'candidate': {
            'id': str(candidate['_id']) if candidate else None,
            'email': candidate['email'] if candidate else assessment['candidate_email'],
            'name': candidate['name'] if candidate else 'Not Registered'
        },
        'summary': {
            'total_questions': total_questions,
            'solved_questions': solved_questions,
            'completion_rate': round((solved_questions / total_questions * 100) if total_questions > 0 else 0, 1),
            'total_time_seconds': total_time,
            'total_time_formatted': f"{total_time // 60}m {total_time % 60}s",
            'total_attempts': total_attempts,
            'total_score': total_score,
            'avg_time_per_question': round(total_time / total_questions) if total_questions > 0 else 0
        },
        'questions': question_stats,
        'submissions': [{
            'id': str(s['_id']),
            'question_id': s.get('question_id', s.get('problem_id')),
            'question_type': s.get('question_type', 'dsa'),
            'candidate_id': s['candidate_id'],
            'code': s.get('code', ''),
            'language': s.get('language', ''),
            'selected_option': s.get('selected_option', ''),
            'query': s.get('query', ''),
            'status': s['status'],
            'score': s.get('score', 0),
            'time_spent_seconds': s.get('time_spent_seconds', 0),
            'attempts': s.get('attempts', 1),
            'submitted_at': s['submitted_at'].isoformat() if isinstance(s.get('submitted_at'), datetime) else s.get('submitted_at')
        } for s in submissions]
    }

@app.route('/api/assessments/<assessment_id>/report', methods=['GET'])
def get_assessment_report(assessment_id):
    try:
        report = build_candidate_report(assessment_id)
        if not report:
            return jsonify({'error': 'Assessment not found'}), 404
        return jsonify(report)
    except Exception as e:
        print(f"Get report error: {e}")
        return jsonify({'error': str(e)}), 500

@app.route('/api/assessments/<assessment_id>/report/download', methods=['GET'])
def download_assessment_report(assessment_id):
    try:
        report = build_candidate_report(assessment_id)
        if not report:
            return jsonify({'error': 'Assessment not found'}), 404
        
        candidate_email = report['candidate']['email'].replace('@', '_at_').replace('.', '_')
        filename = f"candidate_report_{candidate_email}_{assessment_id}.json"
        
        response = app.response_class(
            response=__import__('json').dumps(report, indent=2, ensure_ascii=False),
            status=200,
            mimetype='application/json'
        )
        response.headers['Content-Disposition'] = f'attachment; filename="{filename}"'
        response.headers['Content-Type'] = 'application/json; charset=utf-8'
        return response
    except Exception as e:
        print(f"Download report error: {e}")
        return jsonify({'error': str(e)}), 500

@app.route('/api/health', methods=['GET'])
def health():
    return jsonify({
        'status': 'healthy',
        'leetcode_api': LEETCODE_API_URL,
        'code_execution': 'piston',
        'database': 'mongodb'
    })

@app.route('/api/datasets', methods=['POST'])
def upload_dataset():
    try:
        db, err_response, err_code = require_db()
        if err_response:
            return err_response, err_code
        
        data = request.json
        name = data.get('name', '').strip()
        content = data.get('content', '')
        file_type = data.get('file_type', 'csv')
        description = data.get('description', '')
        created_by = data.get('created_by', '')
        
        if not name or not content:
            return jsonify({'error': 'Name and content are required'}), 400
        
        dataset_doc = {
            'name': name,
            'content': content,
            'file_type': file_type,
            'description': description,
            'created_by': created_by,
            'created_at': datetime.utcnow(),
            'size_bytes': len(content.encode('utf-8'))
        }
        
        result = db.datasets.insert_one(dataset_doc)
        
        return jsonify({
            'id': str(result.inserted_id),
            'name': name,
            'message': 'Dataset uploaded successfully'
        }), 201
    except Exception as e:
        print(f"Upload dataset error: {e}")
        return jsonify({'error': str(e)}), 500

@app.route('/api/datasets', methods=['GET'])
def get_datasets():
    try:
        db, err_response, err_code = require_db()
        if err_response:
            return err_response, err_code
        
        created_by = request.args.get('created_by')
        query = {}
        if created_by:
            query['created_by'] = created_by
        
        datasets = list(db.datasets.find(query))
        
        return jsonify([{
            'id': str(d['_id']),
            'name': d['name'],
            'file_type': d.get('file_type', 'csv'),
            'description': d.get('description', ''),
            'size_bytes': d.get('size_bytes', 0),
            'created_at': d['created_at'].isoformat() if isinstance(d['created_at'], datetime) else d['created_at']
        } for d in datasets])
    except Exception as e:
        print(f"Get datasets error: {e}")
        return jsonify({'error': str(e)}), 500

@app.route('/api/datasets/<dataset_id>', methods=['GET'])
def get_dataset(dataset_id):
    try:
        db, err_response, err_code = require_db()
        if err_response:
            return err_response, err_code
        
        dataset = db.datasets.find_one({'_id': ObjectId(dataset_id)})
        
        if not dataset:
            return jsonify({'error': 'Dataset not found'}), 404
        
        return jsonify({
            'id': str(dataset['_id']),
            'name': dataset['name'],
            'content': dataset.get('content', ''),
            'file_type': dataset.get('file_type', 'csv'),
            'description': dataset.get('description', ''),
            'size_bytes': dataset.get('size_bytes', 0),
            'created_at': dataset['created_at'].isoformat() if isinstance(dataset['created_at'], datetime) else dataset['created_at']
        })
    except Exception as e:
        print(f"Get dataset error: {e}")
        return jsonify({'error': str(e)}), 500

@app.route('/api/datasets/<dataset_id>/download', methods=['GET'])
def download_dataset(dataset_id):
    try:
        db, err_response, err_code = require_db()
        if err_response:
            return err_response, err_code
        
        dataset = db.datasets.find_one({'_id': ObjectId(dataset_id)})
        
        if not dataset:
            return jsonify({'error': 'Dataset not found'}), 404
        
        content = dataset.get('content', '')
        file_type = dataset.get('file_type', 'csv')
        name = dataset['name']
        
        mime_type = 'text/csv' if file_type == 'csv' else 'application/json'
        
        response = app.response_class(
            response=content,
            status=200,
            mimetype=mime_type
        )
        response.headers['Content-Disposition'] = f'attachment; filename="{name}.{file_type}"'
        return response
    except Exception as e:
        print(f"Download dataset error: {e}")
        return jsonify({'error': str(e)}), 500

@app.route('/api/datasets/<dataset_id>', methods=['DELETE'])
def delete_dataset(dataset_id):
    try:
        db, err_response, err_code = require_db()
        if err_response:
            return err_response, err_code
        
        result = db.datasets.delete_one({'_id': ObjectId(dataset_id)})
        
        if result.deleted_count == 0:
            return jsonify({'error': 'Dataset not found'}), 404
        
        return jsonify({'success': True, 'message': 'Dataset deleted'})
    except Exception as e:
        print(f"Delete dataset error: {e}")
        return jsonify({'error': str(e)}), 500

@app.route('/api/submissions/history/<candidate_id>', methods=['GET'])
def get_submission_history(candidate_id):
    try:
        db, err_response, err_code = require_db()
        if err_response:
            return err_response, err_code
        
        limit = request.args.get('limit', 50, type=int)
        skip = request.args.get('skip', 0, type=int)
        
        submissions = list(db.submissions.find(
            {'candidate_id': candidate_id}
        ).sort('submitted_at', -1).skip(skip).limit(limit))
        
        total = db.submissions.count_documents({'candidate_id': candidate_id})
        
        result = []
        for s in submissions:
            assessment = db.assessments.find_one({'_id': ObjectId(s['assessment_id'])}) if s.get('assessment_id') else None
            
            result.append({
                'id': str(s['_id']),
                'assessment_id': s.get('assessment_id'),
                'assessment_title': assessment['title'] if assessment else 'Unknown',
                'question_id': s.get('question_id', s.get('problem_id')),
                'question_type': s.get('question_type', 'dsa'),
                'code': s.get('code', ''),
                'language': s.get('language', ''),
                'query': s.get('query', ''),
                'selected_option': s.get('selected_option', ''),
                'status': s['status'],
                'score': s.get('score', 0),
                'time_spent_seconds': s.get('time_spent_seconds', 0),
                'attempts': s.get('attempts', 1),
                'submitted_at': s['submitted_at'].isoformat() if isinstance(s.get('submitted_at'), datetime) else s.get('submitted_at')
            })
        
        return jsonify({
            'submissions': result,
            'total': total,
            'has_more': (skip + limit) < total
        })
    except Exception as e:
        print(f"Get submission history error: {e}")
        return jsonify({'error': str(e)}), 500

@app.route('/api/candidates/compare', methods=['POST'])
def compare_candidates():
    try:
        db, err_response, err_code = require_db()
        if err_response:
            return err_response, err_code
        
        data = request.json
        assessment_ids = data.get('assessment_ids', [])
        
        if not assessment_ids:
            return jsonify({'error': 'No assessment IDs provided'}), 400
        
        candidates = []
        
        for aid in assessment_ids:
            try:
                assessment = db.assessments.find_one({'_id': ObjectId(aid)})
                if not assessment:
                    continue
                
                submissions = list(db.submissions.find({'assessment_id': aid}))
                
                total_score = sum(s.get('score', 0) for s in submissions)
                total_time = sum(s.get('time_spent_seconds', 0) or 0 for s in submissions)
                solved = len(set(s.get('question_id') for s in submissions if s.get('status') == 'Accepted'))
                total_questions = len(assessment.get('questions', []))
                
                candidates.append({
                    'assessment_id': aid,
                    'candidate_email': assessment['candidate_email'],
                    'assessment_title': assessment['title'],
                    'status': assessment['status'],
                    'total_score': total_score,
                    'total_time_seconds': total_time,
                    'solved_questions': solved,
                    'total_questions': total_questions,
                    'completion_rate': round((solved / total_questions * 100) if total_questions > 0 else 0, 1),
                    'avg_time_per_question': round(total_time / total_questions) if total_questions > 0 else 0,
                    'submissions_count': len(submissions)
                })
            except Exception as e:
                print(f"Error processing assessment {aid}: {e}")
                continue
        
        candidates.sort(key=lambda x: (-x['total_score'], x['total_time_seconds']))
        
        for i, c in enumerate(candidates):
            c['rank'] = i + 1
        
        return jsonify({
            'candidates': candidates,
            'comparison_generated_at': datetime.utcnow().isoformat()
        })
    except Exception as e:
        print(f"Compare candidates error: {e}")
        return jsonify({'error': str(e)}), 500

@app.route('/api/analytics/<recruiter_id>/detailed', methods=['GET'])
def get_detailed_analytics(recruiter_id):
    try:
        db, err_response, err_code = require_db()
        if err_response:
            return err_response, err_code
        
        assessments = list(db.assessments.find({'recruiter_id': recruiter_id}))
        
        total_assessments = len(assessments)
        completed = sum(1 for a in assessments if a['status'] == 'completed')
        pending = sum(1 for a in assessments if a['status'] == 'pending')
        in_progress = sum(1 for a in assessments if a['status'] == 'in_progress')
        
        all_submissions = []
        for a in assessments:
            subs = list(db.submissions.find({'assessment_id': str(a['_id'])}))
            all_submissions.extend(subs)
        
        total_submissions = len(all_submissions)
        accepted = sum(1 for s in all_submissions if s.get('status') == 'Accepted')
        wrong_answer = sum(1 for s in all_submissions if s.get('status') == 'Wrong Answer')
        runtime_error = sum(1 for s in all_submissions if s.get('status') == 'Runtime Error')
        
        avg_score = 0
        scores = [s.get('score', 0) for s in all_submissions if s.get('score')]
        avg_score = sum(scores) / len(scores) if scores else 0
        
        avg_time = 0
        times = [s.get('time_spent_seconds', 0) for s in all_submissions if s.get('time_spent_seconds')]
        avg_time = sum(times) / len(times) if times else 0
        
        type_breakdown = {}
        for s in all_submissions:
            q_type = s.get('question_type', 'dsa')
            if q_type not in type_breakdown:
                type_breakdown[q_type] = {'total': 0, 'accepted': 0, 'total_time': 0, 'total_score': 0}
            type_breakdown[q_type]['total'] += 1
            type_breakdown[q_type]['total_time'] += s.get('time_spent_seconds', 0) or 0
            type_breakdown[q_type]['total_score'] += s.get('score', 0) or 0
            if s.get('status') == 'Accepted':
                type_breakdown[q_type]['accepted'] += 1
        
        for t in type_breakdown:
            if type_breakdown[t]['total'] > 0:
                type_breakdown[t]['avg_time'] = round(type_breakdown[t]['total_time'] / type_breakdown[t]['total'], 1)
                type_breakdown[t]['avg_score'] = round(type_breakdown[t]['total_score'] / type_breakdown[t]['total'], 1)
                type_breakdown[t]['acceptance_rate'] = round(type_breakdown[t]['accepted'] / type_breakdown[t]['total'] * 100, 1)
        
        difficulty_breakdown = {}
        for a in assessments:
            for q in a.get('questions', []):
                diff = q.get('difficulty', 'Medium')
                if diff not in difficulty_breakdown:
                    difficulty_breakdown[diff] = {'total': 0, 'solved': 0}
                difficulty_breakdown[diff]['total'] += 1
        
        for s in all_submissions:
            if s.get('status') == 'Accepted':
                for a in assessments:
                    if str(a['_id']) == s.get('assessment_id'):
                        for q in a.get('questions', []):
                            if q.get('question_id') == s.get('question_id'):
                                diff = q.get('difficulty', 'Medium')
                                if diff in difficulty_breakdown:
                                    difficulty_breakdown[diff]['solved'] += 1
                                break
        
        recent_assessments = []
        for a in sorted(assessments, key=lambda x: x['created_at'], reverse=True)[:10]:
            subs = [s for s in all_submissions if s.get('assessment_id') == str(a['_id'])]
            score = sum(s.get('score', 0) for s in subs)
            recent_assessments.append({
                'id': str(a['_id']),
                'title': a['title'],
                'candidate_email': a['candidate_email'],
                'status': a['status'],
                'score': score,
                'created_at': a['created_at'].isoformat() if isinstance(a['created_at'], datetime) else a['created_at']
            })
        
        return jsonify({
            'summary': {
                'total_assessments': total_assessments,
                'completed': completed,
                'pending': pending,
                'in_progress': in_progress,
                'total_submissions': total_submissions,
                'accepted_submissions': accepted,
                'wrong_answer': wrong_answer,
                'runtime_error': runtime_error,
                'average_score': round(avg_score, 1),
                'average_time_seconds': round(avg_time, 1)
            },
            'type_breakdown': type_breakdown,
            'difficulty_breakdown': difficulty_breakdown,
            'recent_assessments': recent_assessments
        })
    except Exception as e:
        print(f"Get detailed analytics error: {e}")
        return jsonify({'error': str(e)}), 500

@app.route('/api/questions/<question_id>/test-cases', methods=['GET'])
def get_question_test_cases(question_id):
    try:
        db, err_response, err_code = require_db()
        if err_response:
            return err_response, err_code
        
        question = db.questions.find_one({'_id': ObjectId(question_id)})
        
        if not question:
            return jsonify({'error': 'Question not found'}), 404
        
        test_cases = question.get('test_cases', [])
        
        visible_cases = [tc for tc in test_cases if not tc.get('is_hidden', False)]
        hidden_count = len([tc for tc in test_cases if tc.get('is_hidden', False)])
        
        return jsonify({
            'visible_test_cases': visible_cases,
            'hidden_test_cases_count': hidden_count,
            'total_test_cases': len(test_cases)
        })
    except Exception as e:
        print(f"Get test cases error: {e}")
        return jsonify({'error': str(e)}), 500

@app.route('/api/questions/<question_id>/test-cases', methods=['PUT'])
def update_test_cases(question_id):
    try:
        db, err_response, err_code = require_db()
        if err_response:
            return err_response, err_code
        
        data = request.json
        test_cases = data.get('test_cases', [])
        
        result = db.questions.update_one(
            {'_id': ObjectId(question_id)},
            {'$set': {'test_cases': test_cases, 'updated_at': datetime.utcnow()}}
        )
        
        if result.matched_count == 0:
            return jsonify({'error': 'Question not found'}), 404
        
        return jsonify({'success': True, 'message': 'Test cases updated'})
    except Exception as e:
        print(f"Update test cases error: {e}")
        return jsonify({'error': str(e)}), 500

@app.route('/api/assessments/<assessment_id>/auto-submit', methods=['POST'])
def auto_submit_assessment(assessment_id):
    try:
        db, err_response, err_code = require_db()
        if err_response:
            return err_response, err_code
        
        data = request.json
        candidate_id = data.get('candidateId')
        current_draft = data.get('currentDraft', {})
        
        if not candidate_id:
            return jsonify({'error': 'Candidate ID required'}), 400
        
        assessment = db.assessments.find_one({'_id': ObjectId(assessment_id)})
        if not assessment:
            return jsonify({'error': 'Assessment not found'}), 404
        
        drafts = list(db.drafts.find({
            'assessment_id': assessment_id,
            'candidate_id': candidate_id
        }))
        
        submitted_count = 0
        for draft in drafts:
            question_id = draft.get('question_id')
            draft_data = draft.get('draft', {})
            
            existing = db.submissions.find_one({
                'assessment_id': assessment_id,
                'question_id': question_id,
                'candidate_id': candidate_id
            })
            
            if not existing and draft_data:
                submission_doc = {
                    'assessment_id': assessment_id,
                    'question_id': question_id,
                    'candidate_id': candidate_id,
                    'question_type': draft_data.get('type', 'dsa'),
                    'code': draft_data.get('code', ''),
                    'language': draft_data.get('language', ''),
                    'selected_option': draft_data.get('selectedOption', ''),
                    'query': draft_data.get('query', ''),
                    'status': 'Auto-Submitted',
                    'score': 0,
                    'time_spent_seconds': 0,
                    'attempts': 1,
                    'submitted_at': datetime.utcnow()
                }
                db.submissions.insert_one(submission_doc)
                submitted_count += 1
        
        db.assessments.update_one(
            {'_id': ObjectId(assessment_id)},
            {'$set': {'status': 'completed', 'completed_at': datetime.utcnow()}}
        )
        
        return jsonify({
            'success': True,
            'message': f'Assessment auto-submitted. {submitted_count} drafts converted to submissions.',
            'submitted_count': submitted_count
        })
    except Exception as e:
        print(f"Auto-submit error: {e}")
        return jsonify({'error': str(e)}), 500

@app.route('/api/library-packages', methods=['GET'])
def get_library_packages():
    packages = {
        'python': [
            {'name': 'pandas', 'description': 'Data manipulation and analysis'},
            {'name': 'numpy', 'description': 'Numerical computing'},
            {'name': 'scikit-learn', 'description': 'Machine learning'},
            {'name': 'scipy', 'description': 'Scientific computing'},
            {'name': 'matplotlib', 'description': 'Data visualization'},
            {'name': 'seaborn', 'description': 'Statistical data visualization'},
            {'name': 'tensorflow', 'description': 'Deep learning'},
            {'name': 'pytorch', 'description': 'Deep learning'},
            {'name': 'xgboost', 'description': 'Gradient boosting'},
            {'name': 'flask', 'description': 'Web framework'},
            {'name': 'requests', 'description': 'HTTP library'},
            {'name': 'openai', 'description': 'OpenAI API'},
            {'name': 'langchain', 'description': 'LLM framework'}
        ],
        'javascript': [
            {'name': 'express', 'description': 'Web framework'},
            {'name': 'axios', 'description': 'HTTP client'},
            {'name': 'lodash', 'description': 'Utility library'},
            {'name': 'react', 'description': 'UI library'},
            {'name': 'openai', 'description': 'OpenAI API'},
            {'name': 'mongoose', 'description': 'MongoDB ODM'}
        ]
    }
    
    language = request.args.get('language', 'python')
    return jsonify(packages.get(language, []))

@app.route('/api/problems', methods=['GET'])
def get_problems():
    global problems_cache
    
    try:
        limit = request.args.get('limit', 50, type=int)
        skip = request.args.get('skip', 0, type=int)
        difficulty = request.args.get('difficulty', '')
        tags = request.args.get('tags', '')
        
        current_time = time.time()
        
        if problems_cache['data'] and (current_time - problems_cache['timestamp']) < problems_cache['ttl']:
            cached_data = problems_cache['data']
            filtered = cached_data
            if difficulty:
                filtered = [p for p in filtered if p['difficulty'].upper() == difficulty.upper()]
            return jsonify(filtered[skip:skip+limit])
        
        params = f"?limit={limit}"
        if skip:
            params += f"&skip={skip}"
        if difficulty:
            params += f"&difficulty={difficulty.upper()}"
        if tags:
            params += f"&tags={tags}"
        
        response = requests.get(f"{LEETCODE_API_URL}/problems{params}", timeout=30)
        
        if response.status_code == 200:
            data = response.json()
            
            if isinstance(data, str) and 'Too many request' in data:
                return jsonify(SAMPLE_PROBLEMS[:limit])
            
            problems = []
            problem_list = data.get('problemsetQuestionList', [])
            
            for p in problem_list:
                problems.append({
                    'id': p.get('titleSlug', ''),
                    'title': p.get('title', ''),
                    'difficulty': p.get('difficulty', 'Medium'),
                    'description': '',
                    'examples': [],
                    'constraints': [],
                    'topicTags': [tag.get('name', '') for tag in p.get('topicTags', [])],
                    'acRate': p.get('acRate', 0),
                    'frontendQuestionId': p.get('questionFrontendId', p.get('frontendQuestionId', '')),
                    'paidOnly': p.get('paidOnly', False)
                })
            
            if not difficulty and not tags and skip == 0:
                problems_cache['data'] = problems
                problems_cache['timestamp'] = current_time
            
            return jsonify(problems)
        else:
            try:
                if 'Too many request' in response.text:
                    return jsonify(SAMPLE_PROBLEMS[:limit])
            except:
                pass
            
            if problems_cache['data']:
                return jsonify(problems_cache['data'][:limit])
            
            return jsonify(SAMPLE_PROBLEMS[:limit])
            
    except Exception as e:
        print(f"Error fetching problems: {e}")
        if problems_cache['data']:
            return jsonify(problems_cache['data'][:request.args.get('limit', 50, type=int)])
        return jsonify(SAMPLE_PROBLEMS)

@app.route('/api/problems/<slug>', methods=['GET'])
def get_problem(slug):
    try:
        response = requests.get(f"{LEETCODE_API_URL}/select?titleSlug={slug}", timeout=30)
        
        if response.status_code == 200:
            data = response.json()
            
            if isinstance(data, str) and 'Too many request' in data:
                problem = next((p for p in SAMPLE_PROBLEMS if p['id'] == slug), None)
                if problem:
                    return jsonify(problem)
                return jsonify({'error': 'Problem not found'}), 404
            
            hints = data.get('hints', [])
            if isinstance(hints, str):
                hints = [hints] if hints else []
            
            topic_tags_raw = data.get('topicTags', [])
            topic_tags = []
            if isinstance(topic_tags_raw, list):
                for tag in topic_tags_raw:
                    if isinstance(tag, dict):
                        topic_tags.append(tag.get('name', ''))
                    elif isinstance(tag, str):
                        topic_tags.append(tag)
            
            return jsonify({
                'id': data.get('titleSlug', slug),
                'title': data.get('questionTitle', data.get('title', '')),
                'difficulty': data.get('difficulty', 'Medium'),
                'description': data.get('question', ''),
                'examples': [],
                'constraints': [],
                'topicTags': topic_tags,
                'hints': hints,
                'exampleTestcases': data.get('exampleTestcases', ''),
                'starterCode': {
                    'python': data.get('codeSnippets', {}).get('python3', ''),
                    'javascript': data.get('codeSnippets', {}).get('javascript', ''),
                    'cpp': data.get('codeSnippets', {}).get('cpp', ''),
                    'java': data.get('codeSnippets', {}).get('java', '')
                }
            })
        else:
            problem = next((p for p in SAMPLE_PROBLEMS if p['id'] == slug), None)
            if problem:
                return jsonify(problem)
            return jsonify({'error': 'Problem not found'}), 404
            
    except Exception as e:
        print(f"Error fetching problem {slug}: {e}")
        problem = next((p for p in SAMPLE_PROBLEMS if p['id'] == slug), None)
        if problem:
            return jsonify(problem)
        return jsonify({'error': str(e)}), 500

@app.route('/api/daily', methods=['GET'])
def get_daily():
    global daily_cache
    
    try:
        current_time = time.time()
        
        if daily_cache['data'] and (current_time - daily_cache['timestamp']) < daily_cache['ttl']:
            return jsonify(daily_cache['data'])
        
        response = requests.get(f"{LEETCODE_API_URL}/daily", timeout=30)
        
        if response.status_code == 200:
            data = response.json()
            
            if isinstance(data, str):
                return jsonify(SAMPLE_PROBLEMS[0])
            
            if not isinstance(data, dict):
                return jsonify(SAMPLE_PROBLEMS[0])
            
            question_id = data.get('titleSlug', '')
            if not question_id:
                question_link = data.get('questionLink', '')
                if question_link:
                    parts = question_link.split('/')
                    question_id = parts[-2] if len(parts) > 1 else ''
            
            question_title = data.get('questionTitle', '')
            if not question_title:
                question_data = data.get('question')
                if isinstance(question_data, dict):
                    question_title = question_data.get('title', '')
            
            result = {
                'id': question_id,
                'title': question_title,
                'difficulty': data.get('difficulty', 'Medium'),
                'date': data.get('date', ''),
                'questionLink': data.get('questionLink', '')
            }
            
            daily_cache['data'] = result
            daily_cache['timestamp'] = current_time
            
            return jsonify(result)
        else:
            return jsonify(SAMPLE_PROBLEMS[0])
            
    except Exception as e:
        print(f"Error fetching daily: {e}")
        return jsonify(SAMPLE_PROBLEMS[0])

@app.route('/api/contests', methods=['GET'])
def get_contests():
    try:
        response = requests.get(f"{LEETCODE_API_URL}/contest", timeout=30)
        
        if response.status_code == 200:
            data = response.json()
            
            if isinstance(data, str) and 'Too many request' in data:
                return jsonify([])
            
            contests = []
            for contest in data.get('topTwoContests', []):
                contests.append({
                    'title': contest.get('title', ''),
                    'titleSlug': contest.get('titleSlug', ''),
                    'startTime': contest.get('startTime', 0),
                    'duration': contest.get('duration', 0),
                    'cardImg': contest.get('cardImg', '')
                })
            
            return jsonify(contests)
        else:
            return jsonify([])
            
    except Exception as e:
        print(f"Error fetching contests: {e}")
        return jsonify([])

@app.route('/api/user/<username>', methods=['GET'])
def get_user_profile(username):
    try:
        response = requests.get(f"{LEETCODE_API_URL}/{username}", timeout=30)
        
        if response.status_code == 200:
            data = response.json()
            
            if isinstance(data, str) and 'Too many request' in data:
                return jsonify({'error': 'Rate limited'}), 429
            
            return jsonify({
                'username': username,
                'name': data.get('name', ''),
                'avatar': data.get('avatar', ''),
                'ranking': data.get('ranking', 0),
                'country': data.get('country', ''),
                'company': data.get('company', ''),
                'school': data.get('school', ''),
                'about': data.get('about', '')
            })
        else:
            return jsonify({'error': 'User not found'}), 404
            
    except Exception as e:
        print(f"Error fetching user {username}: {e}")
        return jsonify({'error': str(e)}), 500

@app.route('/api/user/<username>/solved', methods=['GET'])
def get_user_solved(username):
    try:
        response = requests.get(f"{LEETCODE_API_URL}/{username}/solved", timeout=30)
        
        if response.status_code == 200:
            data = response.json()
            
            if isinstance(data, str) and 'Too many request' in data:
                return jsonify({'error': 'Rate limited'}), 429
            
            return jsonify(data)
        else:
            return jsonify({'error': 'User not found'}), 404
            
    except Exception as e:
        print(f"Error fetching solved for {username}: {e}")
        return jsonify({'error': str(e)}), 500

@app.route('/api/user/<username>/contest', methods=['GET'])
def get_user_contest(username):
    try:
        response = requests.get(f"{LEETCODE_API_URL}/{username}/contest", timeout=30)
        
        if response.status_code == 200:
            data = response.json()
            
            if isinstance(data, str) and 'Too many request' in data:
                return jsonify({'error': 'Rate limited'}), 429
            
            return jsonify(data)
        else:
            return jsonify({'error': 'User not found'}), 404
            
    except Exception as e:
        print(f"Error fetching contest for {username}: {e}")
        return jsonify({'error': str(e)}), 500

@app.route('/api/run', methods=['POST'])
def run_code():
    try:
        data = request.json
        language = data.get('language', 'python').lower()
        code = data.get('code', '')
        test_input = data.get('input', '')
        
        if not code:
            return jsonify({'error': 'Code is required'}), 400
        
        lang_config = PISTON_LANGUAGES.get(language)
        if not lang_config:
            return jsonify({'error': f'Unsupported language: {language}'}), 400
        
        payload = {
            'language': lang_config['language'],
            'version': lang_config['version'],
            'files': [{'content': code}],
            'stdin': test_input,
            'run_timeout': 10000
        }
        
        response = requests.post(
            f"{PISTON_API_URL}/execute",
            json=payload,
            timeout=30
        )
        
        if response.status_code == 200:
            result = response.json()
            run_result = result.get('run', {})
            
            output = run_result.get('output', '')
            stderr = run_result.get('stderr', '')
            
            if stderr and not output:
                return jsonify({
                    'status': 'error',
                    'output': stderr,
                    'message': 'Runtime Error'
                })
            
            return jsonify({
                'status': 'success',
                'output': output,
                'message': 'Code executed successfully'
            })
        else:
            return jsonify({
                'status': 'error',
                'output': '',
                'message': 'Failed to execute code'
            }), 500
            
    except Exception as e:
        print(f"Error running code: {e}")
        return jsonify({
            'status': 'error',
            'output': '',
            'message': str(e)
        }), 500

@app.route('/api/submit', methods=['POST'])
def submit_code():
    try:
        data = request.json
        language = data.get('language', 'python').lower()
        code = data.get('code', '')
        problem_id = data.get('problemId', '')
        test_cases = data.get('testCases', '')
        
        if not code:
            return jsonify({'error': 'Code is required'}), 400
        
        lang_config = PISTON_LANGUAGES.get(language)
        if not lang_config:
            return jsonify({'error': f'Unsupported language: {language}'}), 400
        
        payload = {
            'language': lang_config['language'],
            'version': lang_config['version'],
            'files': [{'content': code}],
            'stdin': test_cases,
            'run_timeout': 10000
        }
        
        response = requests.post(
            f"{PISTON_API_URL}/execute",
            json=payload,
            timeout=30
        )
        
        if response.status_code == 200:
            result = response.json()
            run_result = result.get('run', {})
            
            output = run_result.get('output', '')
            stderr = run_result.get('stderr', '')
            
            if stderr and not output:
                return jsonify({
                    'status': 'error',
                    'output': stderr,
                    'message': 'Runtime Error',
                    'accepted': False
                })
            
            return jsonify({
                'status': 'success',
                'output': output,
                'message': 'Submitted successfully',
                'accepted': True,
                'runtime': f"{run_result.get('wall_time', 0) * 1000:.0f} ms",
                'memory': f"{run_result.get('memory', 0) / 1024:.1f} MB" if run_result.get('memory') else "N/A"
            })
        else:
            return jsonify({
                'status': 'error',
                'output': '',
                'message': 'Failed to submit code',
                'accepted': False
            }), 500
            
    except Exception as e:
        print(f"Error submitting code: {e}")
        return jsonify({
            'status': 'error',
            'output': '',
            'message': str(e),
            'accepted': False
        }), 500

@app.route('/')
def serve_frontend():
    index_path = os.path.join(STATIC_FOLDER, 'index.html')
    if os.path.exists(index_path):
        return send_from_directory(STATIC_FOLDER, 'index.html')
    return jsonify({'message': 'SkillDuel API', 'status': 'running'})

@app.route('/<path:path>')
def serve_static(path):
    if path.startswith('api/'):
        return jsonify({'error': 'Not found'}), 404
    
    static_file = os.path.join(STATIC_FOLDER, path)
    if os.path.exists(static_file) and os.path.isfile(static_file):
        return send_from_directory(STATIC_FOLDER, path)
    
    index_path = os.path.join(STATIC_FOLDER, 'index.html')
    if os.path.exists(index_path):
        return send_from_directory(STATIC_FOLDER, 'index.html')
    
    return jsonify({'error': 'Not found'}), 404

if __name__ == '__main__':
    port = int(os.getenv('PORT', 5000))
    print(f"🚀 Starting SkillDuel server on port {port}...")
    app.run(host='0.0.0.0', port=port, debug=True)
