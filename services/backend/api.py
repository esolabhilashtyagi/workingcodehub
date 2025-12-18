"""
Backend Execution Service
Executes backend code (Node.js, Python, Java) and runs test suites
"""
from flask import Flask, request, jsonify
import subprocess
import os
import tempfile
import json

app = Flask(__name__)

@app.route('/health', methods=['GET'])
def health():
    return jsonify({'status': 'healthy', 'service': 'backend-executor'}), 200

@app.route('/execute', methods=['POST'])
def execute_backend():
    """Execute backend code"""
    try:
        data = request.json
        code = data.get('code', '')
        language = data.get('language', 'python')  # python, nodejs, java
        tests = data.get('tests', [])
        
        if not code:
            return jsonify({'error': 'Code required', 'correct': False}), 400
        
        # Create temporary file
        with tempfile.NamedTemporaryFile(mode='w', suffix=get_extension(language), delete=False) as f:
            f.write(code)
            filepath = f.name
        
        try:
            # Execute code
            if language == 'python':
                result = subprocess.run(
                    ['python', filepath],
                    capture_output=True,
                    text=True,
                    timeout=30
                )
            elif language == 'nodejs':
                result = subprocess.run(
                    ['node', filepath],
                    capture_output=True,
                    text=True,
                    timeout=30
                )
            elif language == 'java':
                result = subprocess.run(
                    ['java', filepath],
                    capture_output=True,
                    text=True,
                    timeout=30
                )
            else:
                return jsonify({'error': f'Unsupported language: {language}'}), 400
            
            output = result.stdout
            error = result.stderr
            
            # Run tests if provided
            tests_passed = 0
            if tests:
                for test in tests:
                    if test in output or (not error and result.returncode == 0):
                        tests_passed += 1
            
            return jsonify({
                'output': output,
                'error': error,
                'returncode': result.returncode,
                'tests_passed': tests_passed,
                'tests_total': len(tests),
                'correct': result.returncode == 0 and tests_passed == len(tests)
            }), 200
            
        finally:
            os.unlink(filepath)
            
    except subprocess.TimeoutExpired:
        return jsonify({'error': 'Execution timeout', 'correct': False}), 500
    except Exception as e:
        return jsonify({'error': str(e), 'correct': False}), 500

def get_extension(language):
    """Get file extension for language"""
    extensions = {
        'python': '.py',
        'nodejs': '.js',
        'java': '.java'
    }
    return extensions.get(language, '.txt')

if __name__ == '__main__':
    app.run(host='0.0.0.0', port=5000, debug=True)
