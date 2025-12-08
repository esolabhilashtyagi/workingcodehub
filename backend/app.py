from flask import Flask, request, jsonify, send_from_directory, send_file
from flask_cors import CORS
from dotenv import load_dotenv
import os
import requests
import time

load_dotenv()

app = Flask(__name__, static_folder='../frontend/dist', static_url_path='')
CORS(app, resources={r"/api/*": {"origins": "*"}})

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
    'ttl': 3600  # Cache for 1 hour to avoid rate limits
}

daily_cache = {
    'data': None,
    'timestamp': 0,
    'ttl': 3600
}

# Fallback sample problems when API is rate limited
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

@app.route('/api/health', methods=['GET'])
def health():
    return jsonify({
        'status': 'healthy',
        'leetcode_api': LEETCODE_API_URL,
        'code_execution': 'piston'
    })

@app.route('/api/problems', methods=['GET'])
def get_problems():
    """Fetch problems from LeetCode API with caching and fallback"""
    global problems_cache
    
    try:
        limit = request.args.get('limit', 50, type=int)
        skip = request.args.get('skip', 0, type=int)
        difficulty = request.args.get('difficulty', '')
        tags = request.args.get('tags', '')
        
        current_time = time.time()
        
        # Check if we have valid cached data
        if problems_cache['data'] and (current_time - problems_cache['timestamp']) < problems_cache['ttl']:
            print("Returning cached problems data")
            cached_data = problems_cache['data']
            # Apply filters to cached data
            filtered = cached_data
            if difficulty:
                filtered = [p for p in filtered if p['difficulty'].upper() == difficulty.upper()]
            return jsonify(filtered[skip:skip+limit])
        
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
            
            # Check if rate limited
            if isinstance(data, str) and 'Too many request' in data:
                print("Rate limited by LeetCode API, returning fallback data")
                return jsonify(SAMPLE_PROBLEMS[:limit])
            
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
            
            # Cache the results
            if not difficulty and not tags and skip == 0:
                problems_cache['data'] = problems
                problems_cache['timestamp'] = current_time
                print(f"Cached {len(problems)} problems")
            
            return jsonify(problems)
        else:
            # Check if response body indicates rate limiting
            try:
                response_text = response.text
                if 'Too many request' in response_text:
                    print("Rate limited by LeetCode API, returning fallback data")
                    return jsonify(SAMPLE_PROBLEMS[:limit])
            except:
                pass
            
            # Return cached data if available, otherwise fallback
            if problems_cache['data']:
                print("API error, returning stale cached data")
                return jsonify(problems_cache['data'][:limit])
            
            print("API error, returning sample problems")
            return jsonify(SAMPLE_PROBLEMS[:limit])
            
    except Exception as e:
        print(f"Error fetching problems: {e}")
        # Return cached data or fallback on error
        if problems_cache['data']:
            return jsonify(problems_cache['data'][:request.args.get('limit', 50, type=int)])
        return jsonify(SAMPLE_PROBLEMS)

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
    """Fetch daily challenge from LeetCode API with caching and fallback"""
    global daily_cache
    
    try:
        current_time = time.time()
        
        # Check if we have valid cached data
        if daily_cache['data'] and (current_time - daily_cache['timestamp']) < daily_cache['ttl']:
            print("Returning cached daily problem")
            return jsonify(daily_cache['data'])
        
        response = requests.get(f"{LEETCODE_API_URL}/daily", timeout=30)
        
        if response.status_code == 200:
            data = response.json()
            
            # Check if rate limited
            if isinstance(data, str) and 'Too many request' in data:
                print("Rate limited, returning fallback daily problem")
                return jsonify({
                    'questionTitle': 'Two Sum',
                    'titleSlug': 'two-sum',
                    'difficulty': 'Easy',
                    'date': time.strftime('%Y-%m-%d')
                })
            
            # Cache the result
            daily_cache['data'] = data
            daily_cache['timestamp'] = current_time
            
            return jsonify(data)
        else:
            # Check if rate limited
            try:
                if 'Too many request' in response.text:
                    print("Rate limited, returning fallback daily problem")
                    return jsonify({
                        'questionTitle': 'Two Sum',
                        'titleSlug': 'two-sum',
                        'difficulty': 'Easy',
                        'date': time.strftime('%Y-%m-%d')
                    })
            except:
                pass
            
            # Return cached or fallback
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

@app.route('/')
def serve_index():
    """Serve the frontend index.html"""
    if os.path.exists(os.path.join(app.static_folder, 'index.html')):
        return send_from_directory(app.static_folder, 'index.html')
    return jsonify({'message': 'API is running. Frontend not built yet.'}), 200

@app.route('/<path:path>')
def serve_static(path):
    """Serve static files or fallback to index.html for SPA routing"""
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
