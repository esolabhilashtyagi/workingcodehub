from flask import Flask, request, jsonify, send_from_directory
from flask_cors import CORS
from dotenv import load_dotenv
import os
import requests
import time
import psycopg2
from psycopg2.extras import RealDictCursor
import bcrypt
import uuid
from datetime import datetime

load_dotenv()

app = Flask(__name__, static_folder='../frontend/dist', static_url_path='')
CORS(app, resources={r"/api/*": {"origins": "*"}})

LEETCODE_API_URL = os.getenv('LEETCODE_API_URL', 'https://alfa-leetcode-api.onrender.com')
PISTON_API_URL = 'https://emkc.org/api/v2/piston'
DATABASE_URL = os.getenv('DATABASE_URL')

print(f"✓ LeetCode API URL: {LEETCODE_API_URL}")
print(f"✓ Piston Code Execution API: {PISTON_API_URL}")
print(f"✓ Database connected: {bool(DATABASE_URL)}")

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

def get_db():
    return psycopg2.connect(DATABASE_URL, cursor_factory=RealDictCursor)

def init_db():
    conn = get_db()
    cur = conn.cursor()
    
    cur.execute('''
        CREATE TABLE IF NOT EXISTS users (
            id SERIAL PRIMARY KEY,
            email VARCHAR(255) UNIQUE NOT NULL,
            password_hash VARCHAR(255) NOT NULL,
            name VARCHAR(255) NOT NULL,
            role VARCHAR(50) NOT NULL CHECK (role IN ('recruiter', 'candidate')),
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    ''')
    
    cur.execute('''
        CREATE TABLE IF NOT EXISTS assessments (
            id SERIAL PRIMARY KEY,
            title VARCHAR(255) NOT NULL,
            recruiter_id INTEGER REFERENCES users(id),
            candidate_email VARCHAR(255) NOT NULL,
            status VARCHAR(50) DEFAULT 'pending' CHECK (status IN ('pending', 'in_progress', 'completed')),
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    ''')
    
    cur.execute('''
        CREATE TABLE IF NOT EXISTS assessment_questions (
            id SERIAL PRIMARY KEY,
            assessment_id INTEGER REFERENCES assessments(id) ON DELETE CASCADE,
            problem_id VARCHAR(255) NOT NULL,
            problem_title VARCHAR(255) NOT NULL,
            difficulty VARCHAR(50) NOT NULL
        )
    ''')
    
    cur.execute('''
        CREATE TABLE IF NOT EXISTS submissions (
            id SERIAL PRIMARY KEY,
            assessment_id INTEGER REFERENCES assessments(id) ON DELETE CASCADE,
            problem_id VARCHAR(255) NOT NULL,
            candidate_id INTEGER REFERENCES users(id),
            code TEXT NOT NULL,
            language VARCHAR(50) NOT NULL,
            status VARCHAR(50) NOT NULL,
            time_spent_seconds INTEGER DEFAULT 0,
            attempts INTEGER DEFAULT 1,
            submitted_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    ''')
    
    conn.commit()
    cur.close()
    conn.close()
    print("✓ Database tables initialized")

try:
    init_db()
except Exception as e:
    print(f"Database init error: {e}")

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
        
        conn = get_db()
        cur = conn.cursor()
        
        cur.execute('SELECT id FROM users WHERE email = %s', (email,))
        if cur.fetchone():
            return jsonify({'error': 'Email already registered'}), 400
        
        cur.execute(
            'INSERT INTO users (email, password_hash, name, role) VALUES (%s, %s, %s, %s) RETURNING id, email, name, role',
            (email, password_hash, name, role)
        )
        user = cur.fetchone()
        conn.commit()
        cur.close()
        conn.close()
        
        return jsonify({'user': dict(user)}), 201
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
        
        conn = get_db()
        cur = conn.cursor()
        cur.execute('SELECT id, email, password_hash, name, role FROM users WHERE email = %s', (email,))
        user = cur.fetchone()
        cur.close()
        conn.close()
        
        if not user:
            return jsonify({'error': 'Invalid email or password'}), 401
        
        if not bcrypt.checkpw(password.encode('utf-8'), user['password_hash'].encode('utf-8')):
            return jsonify({'error': 'Invalid email or password'}), 401
        
        return jsonify({
            'user': {
                'id': user['id'],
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
        
        conn = get_db()
        cur = conn.cursor()
        
        cur.execute(
            'INSERT INTO assessments (title, recruiter_id, candidate_email) VALUES (%s, %s, %s) RETURNING id',
            (title, recruiter_id, candidate_email)
        )
        assessment_id = cur.fetchone()['id']
        
        for q in questions:
            cur.execute(
                'INSERT INTO assessment_questions (assessment_id, problem_id, problem_title, difficulty) VALUES (%s, %s, %s, %s)',
                (assessment_id, q['id'], q['title'], q['difficulty'])
            )
        
        conn.commit()
        cur.close()
        conn.close()
        
        return jsonify({'id': assessment_id, 'message': 'Assessment created'}), 201
    except Exception as e:
        print(f"Create assessment error: {e}")
        return jsonify({'error': str(e)}), 500

@app.route('/api/assessments/recruiter/<int:recruiter_id>', methods=['GET'])
def get_recruiter_assessments(recruiter_id):
    try:
        conn = get_db()
        cur = conn.cursor()
        
        cur.execute('''
            SELECT a.id, a.title, a.candidate_email, a.status, a.created_at,
                   COUNT(aq.id) as question_count,
                   COUNT(DISTINCT s.problem_id) as completed_count
            FROM assessments a
            LEFT JOIN assessment_questions aq ON a.id = aq.assessment_id
            LEFT JOIN submissions s ON a.id = s.assessment_id AND s.status = 'Accepted'
            WHERE a.recruiter_id = %s
            GROUP BY a.id
            ORDER BY a.created_at DESC
        ''', (recruiter_id,))
        
        assessments = cur.fetchall()
        cur.close()
        conn.close()
        
        return jsonify([dict(a) for a in assessments])
    except Exception as e:
        print(f"Get recruiter assessments error: {e}")
        return jsonify({'error': str(e)}), 500

@app.route('/api/assessments/candidate/<email>', methods=['GET'])
def get_candidate_assessments(email):
    try:
        conn = get_db()
        cur = conn.cursor()
        
        cur.execute('''
            SELECT a.id, a.title, a.status, a.created_at,
                   u.name as recruiter_name,
                   COUNT(aq.id) as question_count
            FROM assessments a
            LEFT JOIN users u ON a.recruiter_id = u.id
            LEFT JOIN assessment_questions aq ON a.id = aq.assessment_id
            WHERE LOWER(a.candidate_email) = LOWER(%s)
            GROUP BY a.id, u.name
            ORDER BY a.created_at DESC
        ''', (email,))
        
        assessments = cur.fetchall()
        cur.close()
        conn.close()
        
        return jsonify([dict(a) for a in assessments])
    except Exception as e:
        print(f"Get candidate assessments error: {e}")
        return jsonify({'error': str(e)}), 500

@app.route('/api/assessments/<int:assessment_id>', methods=['GET'])
def get_assessment(assessment_id):
    try:
        conn = get_db()
        cur = conn.cursor()
        
        cur.execute('SELECT * FROM assessments WHERE id = %s', (assessment_id,))
        assessment = cur.fetchone()
        
        if not assessment:
            return jsonify({'error': 'Assessment not found'}), 404
        
        cur.execute('SELECT * FROM assessment_questions WHERE assessment_id = %s', (assessment_id,))
        questions = cur.fetchall()
        
        cur.execute('SELECT * FROM submissions WHERE assessment_id = %s', (assessment_id,))
        submissions = cur.fetchall()
        
        cur.close()
        conn.close()
        
        result = dict(assessment)
        result['questions'] = [dict(q) for q in questions]
        result['submissions'] = [dict(s) for s in submissions]
        
        return jsonify(result)
    except Exception as e:
        print(f"Get assessment error: {e}")
        return jsonify({'error': str(e)}), 500

@app.route('/api/assessments/<int:assessment_id>/submit', methods=['POST'])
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
        
        conn = get_db()
        cur = conn.cursor()
        
        cur.execute(
            'SELECT id, attempts FROM submissions WHERE assessment_id = %s AND problem_id = %s AND candidate_id = %s ORDER BY id DESC LIMIT 1',
            (assessment_id, problem_id, candidate_id)
        )
        existing = cur.fetchone()
        attempts = (existing['attempts'] + 1) if existing else 1
        
        cur.execute(
            'INSERT INTO submissions (assessment_id, problem_id, candidate_id, code, language, status, time_spent_seconds, attempts) VALUES (%s, %s, %s, %s, %s, %s, %s, %s) RETURNING id',
            (assessment_id, problem_id, candidate_id, code, language, status, time_spent, attempts)
        )
        submission_id = cur.fetchone()['id']
        
        cur.execute('''
            UPDATE assessments SET status = 
                CASE 
                    WHEN (SELECT COUNT(*) FROM assessment_questions WHERE assessment_id = %s) = 
                         (SELECT COUNT(DISTINCT problem_id) FROM submissions WHERE assessment_id = %s AND status = 'Accepted')
                    THEN 'completed'
                    ELSE 'in_progress'
                END
            WHERE id = %s
        ''', (assessment_id, assessment_id, assessment_id))
        
        conn.commit()
        cur.close()
        conn.close()
        
        return jsonify({'id': submission_id, 'message': 'Solution submitted'}), 201
    except Exception as e:
        print(f"Submit solution error: {e}")
        return jsonify({'error': str(e)}), 500

@app.route('/api/assessments/<int:assessment_id>/report', methods=['GET'])
def get_assessment_report(assessment_id):
    try:
        conn = get_db()
        cur = conn.cursor()
        
        cur.execute('''
            SELECT a.*, u.name as recruiter_name, u.email as recruiter_email
            FROM assessments a
            LEFT JOIN users u ON a.recruiter_id = u.id
            WHERE a.id = %s
        ''', (assessment_id,))
        assessment = cur.fetchone()
        
        if not assessment:
            return jsonify({'error': 'Assessment not found'}), 404
        
        cur.execute('SELECT * FROM assessment_questions WHERE assessment_id = %s', (assessment_id,))
        questions = cur.fetchall()
        
        cur.execute('''
            SELECT s.*, u.name as candidate_name, u.email as candidate_email
            FROM submissions s
            LEFT JOIN users u ON s.candidate_id = u.id
            WHERE s.assessment_id = %s
            ORDER BY s.submitted_at DESC
        ''', (assessment_id,))
        submissions = cur.fetchall()
        
        cur.execute('SELECT * FROM users WHERE LOWER(email) = LOWER(%s)', (assessment['candidate_email'],))
        candidate = cur.fetchone()
        
        cur.close()
        conn.close()
        
        total_questions = len(questions)
        solved_questions = len(set(s['problem_id'] for s in submissions if s['status'] == 'Accepted'))
        total_time = sum(s['time_spent_seconds'] or 0 for s in submissions)
        total_attempts = sum(s['attempts'] or 1 for s in submissions)
        
        question_stats = []
        for q in questions:
            q_submissions = [s for s in submissions if s['problem_id'] == q['problem_id']]
            accepted = any(s['status'] == 'Accepted' for s in q_submissions)
            q_time = sum(s['time_spent_seconds'] or 0 for s in q_submissions)
            q_attempts = len(q_submissions)
            
            question_stats.append({
                'problem_id': q['problem_id'],
                'problem_title': q['problem_title'],
                'difficulty': q['difficulty'],
                'solved': accepted,
                'time_spent_seconds': q_time,
                'attempts': q_attempts,
                'last_submission': q_submissions[0] if q_submissions else None
            })
        
        return jsonify({
            'assessment': dict(assessment),
            'candidate': dict(candidate) if candidate else {'email': assessment['candidate_email'], 'name': 'Not Registered'},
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
            'submissions': [dict(s) for s in submissions]
        })
    except Exception as e:
        print(f"Get report error: {e}")
        return jsonify({'error': str(e)}), 500

@app.route('/api/health', methods=['GET'])
def health():
    return jsonify({
        'status': 'healthy',
        'leetcode_api': LEETCODE_API_URL,
        'code_execution': 'piston',
        'database': bool(DATABASE_URL)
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

@app.route('/api/problems/<problem_id>', methods=['GET'])
def get_problem(problem_id):
    try:
        response = requests.get(f"{LEETCODE_API_URL}/select?titleSlug={problem_id}", timeout=30)
        
        if response.status_code == 200:
            data = response.json()
            
            examples = []
            example_testcases = data.get('exampleTestcases', '')
            
            if example_testcases:
                lines = example_testcases.strip().split('\n')
                for line in lines:
                    examples.append({'input': line, 'output': '', 'explanation': ''})
            
            problem = {
                'id': data.get('titleSlug', problem_id),
                'title': data.get('questionTitle', ''),
                'difficulty': data.get('difficulty', 'Medium'),
                'description': data.get('question', ''),
                'examples': examples,
                'constraints': [],
                'topicTags': [tag.get('name', '') for tag in data.get('topicTags', [])],
                'hints': data.get('hints', []),
                'exampleTestcases': example_testcases,
                'codeSnippets': data.get('codeSnippets', []),
                'starterCode': {}
            }
            
            for snippet in data.get('codeSnippets', []):
                lang = snippet.get('langSlug', '').lower()
                if lang == 'python3':
                    problem['starterCode']['python'] = snippet.get('code', '')
                elif lang == 'javascript':
                    problem['starterCode']['javascript'] = snippet.get('code', '')
                elif lang == 'cpp':
                    problem['starterCode']['cpp'] = snippet.get('code', '')
                elif lang == 'java':
                    problem['starterCode']['java'] = snippet.get('code', '')
            
            return jsonify(problem)
        else:
            return jsonify({'error': 'Problem not found'}), 404
            
    except Exception as e:
        print(f"Error fetching problem {problem_id}: {e}")
        return jsonify({'error': str(e)}), 500

@app.route('/api/daily', methods=['GET'])
def get_daily_problem():
    global daily_cache
    
    try:
        current_time = time.time()
        
        if daily_cache['data'] and (current_time - daily_cache['timestamp']) < daily_cache['ttl']:
            return jsonify(daily_cache['data'])
        
        response = requests.get(f"{LEETCODE_API_URL}/daily", timeout=30)
        
        if response.status_code == 200:
            data = response.json()
            
            if isinstance(data, str) and 'Too many request' in data:
                return jsonify({
                    'questionTitle': 'Two Sum',
                    'titleSlug': 'two-sum',
                    'difficulty': 'Easy',
                    'date': time.strftime('%Y-%m-%d')
                })
            
            daily_cache['data'] = data
            daily_cache['timestamp'] = current_time
            
            return jsonify(data)
        else:
            if daily_cache['data']:
                return jsonify(daily_cache['data'])
            
            return jsonify({
                'questionTitle': 'Two Sum',
                'titleSlug': 'two-sum',
                'difficulty': 'Easy',
                'date': time.strftime('%Y-%m-%d')
            })
            
    except Exception as e:
        print(f"Error fetching daily problem: {e}")
        if daily_cache['data']:
            return jsonify(daily_cache['data'])
        return jsonify({
            'questionTitle': 'Two Sum',
            'titleSlug': 'two-sum',
            'difficulty': 'Easy',
            'date': time.strftime('%Y-%m-%d')
        })

def execute_with_piston(language, code, stdin=''):
    lang_config = PISTON_LANGUAGES.get(language.lower())
    if not lang_config:
        return None, f'Unsupported language: {language}'
    
    payload = {
        'language': lang_config['language'],
        'version': lang_config['version'],
        'files': [{'content': code}],
        'stdin': stdin
    }
    
    try:
        response = requests.post(f'{PISTON_API_URL}/execute', json=payload, timeout=30)
        
        if response.status_code != 200:
            return None, f'Execution failed: {response.text}'
        
        return response.json(), None
    except Exception as e:
        return None, str(e)

@app.route('/api/execute', methods=['POST'])
def execute_code():
    try:
        data = request.json
        language = data.get('language', 'python')
        code = data.get('code', '')
        stdin = data.get('stdin', '')
        expected_output = data.get('expectedOutput', '')
        
        if not code:
            return jsonify({'error': 'No code provided'}), 400
        
        result, error = execute_with_piston(language, code, stdin)
        
        if error:
            return jsonify({'status': 'error', 'output': error}), 500
        
        run_result = result.get('run', {})
        compile_result = result.get('compile', {})
        
        stdout = run_result.get('stdout', '')
        stderr = run_result.get('stderr', '')
        compile_stderr = compile_result.get('stderr', '') if compile_result else ''
        exit_code = run_result.get('code', 0)
        
        if compile_stderr:
            return jsonify({'status': 'error', 'output': compile_stderr, 'message': 'Compilation Error'})
        
        if exit_code != 0 or stderr:
            return jsonify({'status': 'error', 'output': stderr or stdout or 'Runtime Error', 'message': 'Runtime Error'})
        
        if expected_output:
            if stdout.strip() == expected_output.strip():
                return jsonify({'status': 'success', 'output': stdout, 'message': 'Accepted'})
            else:
                return jsonify({'status': 'error', 'output': f'Output: {stdout}\nExpected: {expected_output}', 'message': 'Wrong Answer'})
        
        return jsonify({'status': 'success', 'output': stdout, 'message': 'Executed successfully'})
            
    except Exception as e:
        print(f"Execution error: {e}")
        return jsonify({'status': 'error', 'output': f'Execution failed: {str(e)}'}), 500

@app.route('/api/run', methods=['POST'])
def run_code():
    try:
        data = request.json
        language = data.get('language', 'python')
        code = data.get('code', '')
        stdin = data.get('stdin', '')
        
        if not code:
            return jsonify({'error': 'No code provided'}), 400
        
        result, error = execute_with_piston(language, code, stdin)
        
        if error:
            return jsonify({'status': 'error', 'output': error}), 500
        
        run_result = result.get('run', {})
        compile_result = result.get('compile', {})
        
        stdout = run_result.get('stdout', '')
        stderr = run_result.get('stderr', '')
        compile_stderr = compile_result.get('stderr', '') if compile_result else ''
        exit_code = run_result.get('code', 0)
        
        if compile_stderr:
            return jsonify({'status': 'error', 'output': compile_stderr, 'message': 'Compilation Error'})
        
        if exit_code != 0 or stderr:
            return jsonify({'status': 'error', 'output': stderr or stdout or 'Runtime Error', 'message': 'Runtime Error'})
        
        return jsonify({'status': 'success', 'output': stdout, 'message': 'Executed successfully'})
            
    except Exception as e:
        print(f"Run error: {e}")
        return jsonify({'status': 'error', 'output': f'Execution failed: {str(e)}'}), 500

@app.route('/')
def serve_index():
    if os.path.exists(os.path.join(app.static_folder, 'index.html')):
        return send_from_directory(app.static_folder, 'index.html')
    return jsonify({'message': 'API is running. Frontend not built yet.'}), 200

@app.route('/<path:path>')
def serve_static(path):
    if path.startswith('api/'):
        return jsonify({'error': 'Not found'}), 404
    
    static_file = os.path.join(app.static_folder, path)
    if os.path.exists(static_file):
        return send_from_directory(app.static_folder, path)
    
    if os.path.exists(os.path.join(app.static_folder, 'index.html')):
        return send_from_directory(app.static_folder, 'index.html')
    
    return jsonify({'error': 'Not found'}), 404

if __name__ == '__main__':
    port = int(os.getenv('PORT', 5000))
    print(f"🚀 Starting CodeDuel server on port {port}...")
    app.run(host='0.0.0.0', port=port, debug=True, threaded=True)
