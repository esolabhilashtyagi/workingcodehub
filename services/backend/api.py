"""
Backend Execution Service
Executes backend code (Node.js, Python, Java) and runs test suites
Auto-installs dependencies for each language
"""
from flask import Flask, request, jsonify
import subprocess
import os
import tempfile
import json
import re

app = Flask(__name__)

@app.route('/health', methods=['GET'])
def health():
    return jsonify({'status': 'healthy', 'service': 'backend-executor'}), 200

def extract_python_imports(code):
    """Extract Python import statements and required packages"""
    imports = set()
    for line in code.split('\n'):
        if re.match(r'^\s*import\s+', line) or re.match(r'^\s*from\s+', line):
            match = re.match(r'^\s*(?:from|import)\s+([a-zA-Z0-9_-]+)', line)
            if match:
                pkg = match.group(1)
                if pkg not in ['sys', 'os', 'json', 'math', 're', 'datetime', 'time', 'collections', 'itertools', 'functools', 'pathlib', 'subprocess']:
                    imports.add(pkg)
    return list(imports)

def extract_js_imports(code):
    """Extract Node.js require/import statements"""
    imports = set()
    for match in re.finditer(r"(?:require|import)\s+['\"]([a-zA-Z0-9_@\-/]+)['\"]", code):
        pkg = match.group(1)
        if not pkg.startswith('.') and not pkg.startswith('/'):
            imports.add(pkg.split('/')[0])
    return list(imports)

def extract_java_imports(code):
    """Extract Java import statements"""
    imports = set()
    for match in re.finditer(r'import\s+([a-zA-Z0-9_.]+);', code):
        pkg = match.group(1)
        if not pkg.startswith('java.') and not pkg.startswith('javax.'):
            imports.add(pkg.split('.')[0])
    return list(imports)

@app.route('/execute', methods=['POST'])
def execute_backend():
    """Execute backend code with auto-dependency installation"""
    try:
        data = request.json
        code = data.get('code', '')
        language = data.get('language', 'python')
        tests = data.get('tests', [])
        
        if not code:
            return jsonify({'error': 'Code required', 'correct': False}), 400
        
        # Create temporary file
        ext = get_extension(language)
        with tempfile.NamedTemporaryFile(mode='w', suffix=ext, delete=False) as f:
            f.write(code)
            filepath = f.name
        
        try:
            if language == 'python':
                imports = extract_python_imports(code)
                if imports:
                    install_cmd = ['pip', 'install', '-q'] + imports
                    subprocess.run(install_cmd, timeout=120, capture_output=True)
                
                result = subprocess.run(
                    ['python', filepath],
                    capture_output=True,
                    text=True,
                    timeout=60
                )
            
            elif language in ['nodejs', 'js', 'node']:
                imports = extract_js_imports(code)
                if imports:
                    for pkg in imports:
                        subprocess.run(
                            ['npm', 'install', '-g', pkg],
                            timeout=120,
                            capture_output=True
                        )
                
                result = subprocess.run(
                    ['node', filepath],
                    capture_output=True,
                    text=True,
                    timeout=60
                )
            
            elif language == 'java':
                result = subprocess.run(
                    ['javac', filepath],
                    capture_output=True,
                    text=True,
                    timeout=60
                )
                if result.returncode == 0:
                    classname = os.path.splitext(os.path.basename(filepath))[0]
                    result = subprocess.run(
                        ['java', '-cp', os.path.dirname(filepath), classname],
                        capture_output=True,
                        text=True,
                        timeout=60
                    )
            else:
                return jsonify({'error': f'Unsupported language: {language}'}), 400
            
            output = result.stdout or ''
            error = result.stderr or ''
            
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
                'correct': result.returncode == 0 and (not tests or tests_passed >= len(tests) * 0.8)
            }), 200
            
        finally:
            os.unlink(filepath)
            
    except subprocess.TimeoutExpired:
        return jsonify({'error': 'Execution timeout (max 120s)', 'correct': False}), 500
    except Exception as e:
        return jsonify({'error': str(e), 'correct': False}), 500

def get_extension(language):
    """Get file extension for language"""
    extensions = {
        'python': '.py',
        'nodejs': '.js',
        'node': '.js',
        'js': '.js',
        'java': '.java'
    }
    return extensions.get(language, '.txt')

if __name__ == '__main__':
    app.run(host='0.0.0.0', port=5000, debug=True)
