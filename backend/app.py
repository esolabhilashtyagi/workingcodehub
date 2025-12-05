from flask import Flask, request, jsonify
from flask_cors import CORS
from dotenv import load_dotenv
import os
import requests
import time
import base64

load_dotenv()

app = Flask(__name__)
CORS(app)

# API Configuration
LEETCODE_API_URL = os.getenv('LEETCODE_API_URL', 'https://alfa-leetcode-api.onrender.com')
JUDGE0_API_URL = os.getenv('JUDGE0_API_URL', 'https://judge0-ce.p.rapidapi.com/submissions')
RAPIDAPI_KEY = os.getenv('RAPIDAPI_KEY', '')
RAPIDAPI_HOST = os.getenv('RAPIDAPI_HOST', 'judge0-ce.p.rapidapi.com')

print(f"✓ LeetCode API URL: {LEETCODE_API_URL}")
print(f"✓ Judge0 API configured: {'Yes' if RAPIDAPI_KEY else 'No'}")

# Language ID mappings for Judge0
LANGUAGE_IDS = {
    'python': 71,
    'python3': 71,
    'javascript': 63,
    'cpp': 54,
    'c++': 54,
    'java': 62,
    'c': 50,
    'go': 60,
    'rust': 73,
    'typescript': 74
}

# Cache for LeetCode data
problems_cache = {
    'data': None,
    'timestamp': 0,
    'ttl': 300
}

@app.route('/api/health', methods=['GET'])
def health():
    return jsonify({
        'status': 'healthy',
        'leetcode_api': LEETCODE_API_URL,
        'judge0': 'configured' if RAPIDAPI_KEY else 'not configured'
    })

@app.route('/api/problems', methods=['GET'])
def get_problems():
    """Fetch problems from LeetCode API"""
    try:
        limit = request.args.get('limit', 50, type=int)
        skip = request.args.get('skip', 0, type=int)
        difficulty = request.args.get('difficulty', '')
        tags = request.args.get('tags', '')
        
        # Build query params
        params = f"?limit={limit}"
        if skip:
            params += f"&skip={skip}"
        if difficulty:
            params += f"&difficulty={difficulty.upper()}"
        if tags:
            params += f"&tags={tags}"
        
        # Fetch from LeetCode API
        response = requests.get(f"{LEETCODE_API_URL}/problems{params}", timeout=30)
        
        if response.status_code == 200:
            data = response.json()
            # Transform to our format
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
            
            return jsonify(problems)
        else:
            return jsonify({'error': 'Failed to fetch problems from LeetCode API'}), 500
            
    except Exception as e:
        print(f"Error fetching problems: {e}")
        return jsonify({'error': str(e)}), 500

@app.route('/api/problems/<problem_id>', methods=['GET'])
def get_problem(problem_id):
    """Fetch specific problem details from LeetCode API"""
    try:
        response = requests.get(
            f"{LEETCODE_API_URL}/select?titleSlug={problem_id}",
            timeout=30
        )
        
        if response.status_code == 200:
            data = response.json()
            
            # Parse examples from content
            examples = []
            hints = data.get('hints', [])
            example_testcases = data.get('exampleTestcases', '')
            
            # Create examples from exampleTestcases
            if example_testcases:
                lines = example_testcases.strip().split('\n')
                for i, line in enumerate(lines):
                    examples.append({
                        'input': line,
                        'output': '',
                        'explanation': ''
                    })
            
            problem = {
                'id': data.get('titleSlug', problem_id),
                'title': data.get('questionTitle', ''),
                'difficulty': data.get('difficulty', 'Medium'),
                'description': data.get('question', ''),
                'examples': examples,
                'constraints': [],
                'topicTags': [tag.get('name', '') for tag in data.get('topicTags', [])],
                'hints': hints,
                'exampleTestcases': example_testcases,
                'codeSnippets': data.get('codeSnippets', []),
                'starterCode': {}
            }
            
            # Extract starter code for different languages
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
    """Fetch daily challenge from LeetCode API"""
    try:
        response = requests.get(f"{LEETCODE_API_URL}/daily", timeout=30)
        
        if response.status_code == 200:
            return jsonify(response.json())
        else:
            return jsonify({'error': 'Failed to fetch daily problem'}), 500
            
    except Exception as e:
        print(f"Error fetching daily problem: {e}")
        return jsonify({'error': str(e)}), 500

@app.route('/api/contests', methods=['GET'])
def get_contests():
    """Fetch contests from LeetCode API"""
    try:
        # Get upcoming contests
        response = requests.get(f"{LEETCODE_API_URL}/contests", timeout=30)
        
        if response.status_code == 200:
            return jsonify(response.json())
        else:
            # Return mock data if API fails
            return jsonify({
                'contests': [],
                'message': 'Could not fetch live contest data'
            })
            
    except Exception as e:
        print(f"Error fetching contests: {e}")
        return jsonify({'error': str(e)}), 500

@app.route('/api/user/<username>', methods=['GET'])
def get_user_profile(username):
    """Fetch user profile from LeetCode API"""
    try:
        response = requests.get(f"{LEETCODE_API_URL}/{username}", timeout=30)
        
        if response.status_code == 200:
            return jsonify(response.json())
        else:
            return jsonify({'error': 'User not found'}), 404
            
    except Exception as e:
        print(f"Error fetching user {username}: {e}")
        return jsonify({'error': str(e)}), 500

@app.route('/api/user/<username>/contest', methods=['GET'])
def get_user_contest(username):
    """Fetch user contest history from LeetCode API"""
    try:
        response = requests.get(f"{LEETCODE_API_URL}/{username}/contest", timeout=30)
        
        if response.status_code == 200:
            return jsonify(response.json())
        else:
            return jsonify({'error': 'Contest data not found'}), 404
            
    except Exception as e:
        print(f"Error fetching contest data for {username}: {e}")
        return jsonify({'error': str(e)}), 500

@app.route('/api/user/<username>/solved', methods=['GET'])
def get_user_solved(username):
    """Fetch user solved problems from LeetCode API"""
    try:
        response = requests.get(f"{LEETCODE_API_URL}/{username}/solved", timeout=30)
        
        if response.status_code == 200:
            return jsonify(response.json())
        else:
            return jsonify({'error': 'Data not found'}), 404
            
    except Exception as e:
        print(f"Error fetching solved data for {username}: {e}")
        return jsonify({'error': str(e)}), 500

@app.route('/api/execute', methods=['POST'])
def execute_code():
    """Execute code using Judge0 API"""
    try:
        data = request.json
        language = data.get('language', 'python')
        code = data.get('code', '')
        stdin = data.get('stdin', '')
        expected_output = data.get('expectedOutput', '')
        
        if not code:
            return jsonify({'error': 'No code provided'}), 400
        
        if not RAPIDAPI_KEY:
            return jsonify({
                'status': 'error',
                'output': 'Judge0 API not configured. Please add RAPIDAPI_KEY.'
            }), 500
        
        # Get language ID
        language_id = LANGUAGE_IDS.get(language.lower())
        if not language_id:
            return jsonify({'error': f'Unsupported language: {language}'}), 400
        
        # Prepare submission
        headers = {
            'content-type': 'application/json',
            'X-RapidAPI-Key': RAPIDAPI_KEY,
            'X-RapidAPI-Host': RAPIDAPI_HOST
        }
        
        submission_data = {
            'language_id': language_id,
            'source_code': base64.b64encode(code.encode()).decode(),
            'stdin': base64.b64encode(stdin.encode()).decode() if stdin else '',
        }
        
        if expected_output:
            submission_data['expected_output'] = base64.b64encode(expected_output.encode()).decode()
        
        # Submit to Judge0
        response = requests.post(
            JUDGE0_API_URL,
            json=submission_data,
            headers=headers,
            params={'base64_encoded': 'true', 'wait': 'true'}
        )
        
        if response.status_code not in [200, 201]:
            print(f"Judge0 error: {response.status_code} - {response.text}")
            return jsonify({
                'status': 'error',
                'output': f'Execution failed: {response.text}'
            }), 500
        
        result = response.json()
        
        # Parse result
        status_id = result.get('status', {}).get('id', 0)
        status_desc = result.get('status', {}).get('description', 'Unknown')
        
        stdout = ''
        stderr = ''
        compile_output = ''
        
        if result.get('stdout'):
            stdout = base64.b64decode(result['stdout']).decode('utf-8', errors='ignore')
        if result.get('stderr'):
            stderr = base64.b64decode(result['stderr']).decode('utf-8', errors='ignore')
        if result.get('compile_output'):
            compile_output = base64.b64decode(result['compile_output']).decode('utf-8', errors='ignore')
        
        runtime = result.get('time', 'N/A')
        memory = result.get('memory', 'N/A')
        
        # Status codes: 3 = Accepted, 4 = Wrong Answer, 5 = Time Limit, 6 = Compilation Error, etc.
        if status_id == 3:
            return jsonify({
                'status': 'success',
                'output': stdout,
                'runtime': f'{runtime}s' if runtime != 'N/A' else 'N/A',
                'memory': f'{memory} KB' if memory != 'N/A' else 'N/A',
                'message': 'Accepted'
            })
        elif status_id == 6:
            return jsonify({
                'status': 'error',
                'output': compile_output or 'Compilation Error',
                'message': 'Compilation Error'
            })
        elif status_id == 5:
            return jsonify({
                'status': 'error',
                'output': 'Time Limit Exceeded',
                'message': 'Time Limit Exceeded'
            })
        elif status_id == 4:
            return jsonify({
                'status': 'error',
                'output': stdout,
                'expected': expected_output,
                'message': 'Wrong Answer'
            })
        else:
            return jsonify({
                'status': 'error',
                'output': stderr or stdout or compile_output or status_desc,
                'message': status_desc
            })
            
    except Exception as e:
        print(f"Execution error: {e}")
        return jsonify({
            'status': 'error',
            'output': f'Execution failed: {str(e)}'
        }), 500

@app.route('/api/run', methods=['POST'])
def run_code():
    """Run code with custom input using Judge0 API"""
    try:
        data = request.json
        language = data.get('language', 'python')
        code = data.get('code', '')
        stdin = data.get('stdin', '')
        
        if not code:
            return jsonify({'error': 'No code provided'}), 400
        
        if not RAPIDAPI_KEY:
            return jsonify({
                'status': 'error',
                'output': 'Judge0 API not configured'
            }), 500
        
        # Get language ID
        language_id = LANGUAGE_IDS.get(language.lower())
        if not language_id:
            return jsonify({'error': f'Unsupported language: {language}'}), 400
        
        headers = {
            'content-type': 'application/json',
            'X-RapidAPI-Key': RAPIDAPI_KEY,
            'X-RapidAPI-Host': RAPIDAPI_HOST
        }
        
        submission_data = {
            'language_id': language_id,
            'source_code': base64.b64encode(code.encode()).decode(),
            'stdin': base64.b64encode(stdin.encode()).decode() if stdin else '',
        }
        
        response = requests.post(
            JUDGE0_API_URL,
            json=submission_data,
            headers=headers,
            params={'base64_encoded': 'true', 'wait': 'true'}
        )
        
        if response.status_code not in [200, 201]:
            return jsonify({
                'status': 'error',
                'output': f'Execution failed: {response.text}'
            }), 500
        
        result = response.json()
        
        stdout = ''
        stderr = ''
        compile_output = ''
        
        if result.get('stdout'):
            stdout = base64.b64decode(result['stdout']).decode('utf-8', errors='ignore')
        if result.get('stderr'):
            stderr = base64.b64decode(result['stderr']).decode('utf-8', errors='ignore')
        if result.get('compile_output'):
            compile_output = base64.b64decode(result['compile_output']).decode('utf-8', errors='ignore')
        
        status_id = result.get('status', {}).get('id', 0)
        runtime = result.get('time', 'N/A')
        memory = result.get('memory', 'N/A')
        
        if status_id == 3:
            return jsonify({
                'status': 'success',
                'output': stdout,
                'runtime': f'{runtime}s',
                'memory': f'{memory} KB'
            })
        elif status_id == 6:
            return jsonify({
                'status': 'error',
                'output': compile_output or 'Compilation Error'
            })
        else:
            return jsonify({
                'status': 'error',
                'output': stderr or stdout or compile_output or result.get('status', {}).get('description', 'Error')
            })
            
    except Exception as e:
        print(f"Run error: {e}")
        return jsonify({
            'status': 'error',
            'output': f'Execution failed: {str(e)}'
        }), 500

if __name__ == '__main__':
    port = int(os.getenv('BACKEND_PORT', 8000))
    print(f"🚀 Starting CodeDuel API server on port {port}...")
    app.run(host='0.0.0.0', port=port, debug=True, threaded=True)
