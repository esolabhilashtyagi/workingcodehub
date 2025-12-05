from flask import Flask, request, jsonify
from flask_cors import CORS
from dotenv import load_dotenv
import os
import requests
import time

load_dotenv()

app = Flask(__name__)
CORS(app)

# API Configuration
LEETCODE_API_URL = os.getenv('LEETCODE_API_URL', 'https://alfa-leetcode-api.onrender.com')
PISTON_API_URL = 'https://emkc.org/api/v2/piston'

print(f"✓ LeetCode API URL: {LEETCODE_API_URL}")
print(f"✓ Piston Code Execution API: {PISTON_API_URL}")

# Language mappings for Piston API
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

def execute_with_piston(language, code, stdin=''):
    """Execute code using Piston API (free, no subscription required)"""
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
        response = requests.post(
            f'{PISTON_API_URL}/execute',
            json=payload,
            timeout=30
        )
        
        if response.status_code != 200:
            return None, f'Execution failed: {response.text}'
        
        return response.json(), None
    except Exception as e:
        return None, str(e)

@app.route('/api/execute', methods=['POST'])
def execute_code():
    """Execute code using Piston API"""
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
            return jsonify({
                'status': 'error',
                'output': error
            }), 500
        
        run_result = result.get('run', {})
        compile_result = result.get('compile', {})
        
        stdout = run_result.get('stdout', '')
        stderr = run_result.get('stderr', '')
        compile_stderr = compile_result.get('stderr', '') if compile_result else ''
        exit_code = run_result.get('code', 0)
        
        if compile_stderr:
            return jsonify({
                'status': 'error',
                'output': compile_stderr,
                'message': 'Compilation Error'
            })
        
        if exit_code != 0 or stderr:
            return jsonify({
                'status': 'error',
                'output': stderr or stdout or 'Runtime Error',
                'message': 'Runtime Error'
            })
        
        if expected_output:
            if stdout.strip() == expected_output.strip():
                return jsonify({
                    'status': 'success',
                    'output': stdout,
                    'message': 'Accepted'
                })
            else:
                return jsonify({
                    'status': 'error',
                    'output': f'Output: {stdout}\nExpected: {expected_output}',
                    'message': 'Wrong Answer'
                })
        
        return jsonify({
            'status': 'success',
            'output': stdout,
            'message': 'Executed successfully'
        })
            
    except Exception as e:
        print(f"Execution error: {e}")
        return jsonify({
            'status': 'error',
            'output': f'Execution failed: {str(e)}'
        }), 500

@app.route('/api/run', methods=['POST'])
def run_code():
    """Run code with custom input using Piston API"""
    try:
        data = request.json
        language = data.get('language', 'python')
        code = data.get('code', '')
        stdin = data.get('stdin', '')
        
        if not code:
            return jsonify({'error': 'No code provided'}), 400
        
        result, error = execute_with_piston(language, code, stdin)
        
        if error:
            return jsonify({
                'status': 'error',
                'output': error
            }), 500
        
        run_result = result.get('run', {})
        compile_result = result.get('compile', {})
        
        stdout = run_result.get('stdout', '')
        stderr = run_result.get('stderr', '')
        compile_stderr = compile_result.get('stderr', '') if compile_result else ''
        exit_code = run_result.get('code', 0)
        
        if compile_stderr:
            return jsonify({
                'status': 'error',
                'output': compile_stderr,
                'message': 'Compilation Error'
            })
        
        if exit_code != 0 or stderr:
            return jsonify({
                'status': 'error',
                'output': stderr or stdout or 'Runtime Error',
                'message': 'Runtime Error'
            })
        
        return jsonify({
            'status': 'success',
            'output': stdout,
            'message': 'Executed successfully'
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
