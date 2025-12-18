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
PISTON_API_URL = 'https://emkc.org/api/v2/piston'
MONGODB_URI = os.getenv('MONGODB_URI')

print(f"✓ LeetCode API URL: {LEETCODE_API_URL}")
print(f"✓ Piston Code Execution API: {PISTON_API_URL}")
print(f"✓ MongoDB connected: {bool(MONGODB_URI)}")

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
        if test_db:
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

@app.route('/api/auth/register', methods=['POST'])
def register():
    try:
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
        
        db = get_db()
        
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
        data = request.json
        email = data.get('email', '').strip().lower()
        password = data.get('password', '')
        
        if not email or not password:
            return jsonify({'error': 'Email and password are required'}), 400
        
        db = get_db()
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

@app.route('/api/assessments', methods=['POST'])
def create_assessment():
    try:
        data = request.json
        recruiter_id = data.get('recruiterId')
        title = data.get('title', '').strip()
        candidate_email = data.get('candidateEmail', '').strip().lower()
        questions = data.get('questions', [])
        
        if not recruiter_id or not title or not candidate_email or not questions:
            return jsonify({'error': 'Missing required fields'}), 400
        
        db = get_db()
        
        assessment_doc = {
            'title': title,
            'recruiter_id': recruiter_id,
            'candidate_email': candidate_email,
            'status': 'pending',
            'created_at': datetime.utcnow(),
            'questions': [
                {
                    'problem_id': q['id'],
                    'problem_title': q['title'],
                    'difficulty': q['difficulty']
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
        db = get_db()
        
        assessments = list(db.assessments.find({'recruiter_id': recruiter_id}))
        
        result = []
        for a in assessments:
            submissions = list(db.submissions.find({'assessment_id': str(a['_id'])}))
            accepted_problems = set(s['problem_id'] for s in submissions if s.get('status') == 'Accepted')
            
            result.append({
                'id': str(a['_id']),
                'title': a['title'],
                'candidate_email': a['candidate_email'],
                'status': a['status'],
                'created_at': a['created_at'].isoformat() if isinstance(a['created_at'], datetime) else a['created_at'],
                'question_count': len(a.get('questions', [])),
                'completed_count': len(accepted_problems)
            })
        
        return jsonify(result)
    except Exception as e:
        print(f"Get recruiter assessments error: {e}")
        return jsonify({'error': str(e)}), 500

@app.route('/api/assessments/candidate/<email>', methods=['GET'])
def get_candidate_assessments(email):
    try:
        db = get_db()
        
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
        db = get_db()
        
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
            'created_at': assessment['created_at'].isoformat() if isinstance(assessment['created_at'], datetime) else assessment['created_at'],
            'questions': assessment.get('questions', []),
            'submissions': [{
                'id': str(s['_id']),
                'problem_id': s['problem_id'],
                'candidate_id': s['candidate_id'],
                'code': s['code'],
                'language': s['language'],
                'status': s['status'],
                'time_spent_seconds': s.get('time_spent_seconds', 0),
                'attempts': s.get('attempts', 1),
                'submitted_at': s['submitted_at'].isoformat() if isinstance(s.get('submitted_at'), datetime) else s.get('submitted_at')
            } for s in submissions]
        }
        
        return jsonify(result)
    except Exception as e:
        print(f"Get assessment error: {e}")
        return jsonify({'error': str(e)}), 500

@app.route('/api/assessments/<assessment_id>/submit', methods=['POST'])
def submit_solution(assessment_id):
    try:
        data = request.json
        problem_id = data.get('problemId')
        candidate_id = data.get('candidateId')
        code = data.get('code', '')
        language = data.get('language', 'python')
        status = data.get('status', 'Submitted')
        time_spent = data.get('timeSpent', 0)
        
        if not problem_id or not candidate_id or not code:
            return jsonify({'error': 'Missing required fields'}), 400
        
        db = get_db()
        
        existing = db.submissions.find_one(
            {'assessment_id': assessment_id, 'problem_id': problem_id, 'candidate_id': candidate_id},
            sort=[('_id', -1)]
        )
        attempts = (existing.get('attempts', 0) + 1) if existing else 1
        
        submission_doc = {
            'assessment_id': assessment_id,
            'problem_id': problem_id,
            'candidate_id': candidate_id,
            'code': code,
            'language': language,
            'status': status,
            'time_spent_seconds': time_spent,
            'attempts': attempts,
            'submitted_at': datetime.utcnow()
        }
        
        result = db.submissions.insert_one(submission_doc)
        
        assessment = db.assessments.find_one({'_id': ObjectId(assessment_id)})
        if assessment:
            total_questions = len(assessment.get('questions', []))
            submissions = list(db.submissions.find({'assessment_id': assessment_id, 'status': 'Accepted'}))
            solved_problems = len(set(s['problem_id'] for s in submissions))
            
            new_status = 'completed' if solved_problems >= total_questions else 'in_progress'
            db.assessments.update_one({'_id': ObjectId(assessment_id)}, {'$set': {'status': new_status}})
        
        return jsonify({'id': str(result.inserted_id), 'message': 'Solution submitted'}), 201
    except Exception as e:
        print(f"Submit solution error: {e}")
        return jsonify({'error': str(e)}), 500

def build_candidate_report(assessment_id):
    db = get_db()
    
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
    solved_questions = len(set(s['problem_id'] for s in submissions if s.get('status') == 'Accepted'))
    total_time = sum(s.get('time_spent_seconds', 0) or 0 for s in submissions)
    total_attempts = sum(s.get('attempts', 1) or 1 for s in submissions)
    
    question_stats = []
    for q in questions:
        q_submissions = [s for s in submissions if s['problem_id'] == q['problem_id']]
        accepted = any(s.get('status') == 'Accepted' for s in q_submissions)
        q_time = sum(s.get('time_spent_seconds', 0) or 0 for s in q_submissions)
        q_attempts = len(q_submissions)
        
        last_sub = None
        if q_submissions:
            last_sub = {
                'id': str(q_submissions[0]['_id']),
                'code': q_submissions[0].get('code', ''),
                'language': q_submissions[0].get('language', 'python'),
                'status': q_submissions[0].get('status', ''),
                'time_spent_seconds': q_submissions[0].get('time_spent_seconds', 0)
            }
        
        question_stats.append({
            'problem_id': q['problem_id'],
            'problem_title': q['problem_title'],
            'difficulty': q['difficulty'],
            'solved': accepted,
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
            'avg_time_per_question': round(total_time / total_questions) if total_questions > 0 else 0
        },
        'questions': question_stats,
        'submissions': [{
            'id': str(s['_id']),
            'problem_id': s['problem_id'],
            'candidate_id': s['candidate_id'],
            'code': s['code'],
            'language': s['language'],
            'status': s['status'],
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
    return jsonify({'message': 'CodeDuel API', 'status': 'running'})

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
    print("🚀 Starting CodeDuel server on port 5000...")
    app.run(host='0.0.0.0', port=5000, debug=True)
