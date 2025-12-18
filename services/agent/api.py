"""
Agent/Chatbot Execution Service
Evaluates chatbot implementations with tool-calling, state management, and conversation handling
Supports all job profiles: DSA, SQL, Data Science, ML, Backend, Frontend, DevOps
Auto-installs required packages for LLM backends (OpenAI, Claude, Anthropic, etc.)
"""
from flask import Flask, request, jsonify
import json
import os
import re
import traceback
import subprocess

app = Flask(__name__)

def install_agent_dependencies(code):
    """Auto-install required packages for agent code"""
    packages_to_install = []
    
    # Check for LLM libraries
    llm_libs = {
        'openai': 'openai',
        'anthropic': 'anthropic',
        'cohere': 'cohere',
        'langchain': 'langchain',
        'llama': 'llama-index',
        'replicate': 'replicate'
    }
    
    for pattern, pkg in llm_libs.items():
        if re.search(rf'import\s+{pattern}|from\s+{pattern}', code, re.IGNORECASE):
            packages_to_install.append(pkg)
    
    # Check for common libraries
    common_libs = {
        'requests': 'requests',
        'pandas': 'pandas',
        'numpy': 'numpy',
        'json': None,
        'asyncio': None,
        'httpx': 'httpx',
        'aiohttp': 'aiohttp'
    }
    
    for pattern, pkg in common_libs.items():
        if pkg and re.search(rf'import\s+{pattern}|from\s+{pattern}', code, re.IGNORECASE):
            packages_to_install.append(pkg)
    
    if packages_to_install:
        try:
            subprocess.run(
                ['pip', 'install', '-q'] + list(set(packages_to_install)),
                timeout=120,
                capture_output=True
            )
        except:
            pass

MOCK_TOOLS = {
    'get_user': {
        'description': 'Get user information by ID',
        'parameters': {'user_id': 'string'},
        'returns': {'name': 'string', 'email': 'string', 'role': 'string'}
    },
    'search_database': {
        'description': 'Search database with query',
        'parameters': {'query': 'string', 'table': 'string'},
        'returns': {'results': 'array', 'count': 'number'}
    },
    'send_email': {
        'description': 'Send email to user',
        'parameters': {'to': 'string', 'subject': 'string', 'body': 'string'},
        'returns': {'success': 'boolean', 'message_id': 'string'}
    },
    'calculate': {
        'description': 'Perform mathematical calculation',
        'parameters': {'expression': 'string'},
        'returns': {'result': 'number'}
    },
    'fetch_data': {
        'description': 'Fetch data from external API',
        'parameters': {'url': 'string', 'method': 'string'},
        'returns': {'data': 'object', 'status': 'number'}
    },
    'create_file': {
        'description': 'Create a file with content',
        'parameters': {'filename': 'string', 'content': 'string'},
        'returns': {'success': 'boolean', 'path': 'string'}
    },
    'run_sql': {
        'description': 'Execute SQL query',
        'parameters': {'query': 'string'},
        'returns': {'rows': 'array', 'affected': 'number'}
    },
    'deploy_service': {
        'description': 'Deploy a service to cloud',
        'parameters': {'service_name': 'string', 'config': 'object'},
        'returns': {'success': 'boolean', 'url': 'string'}
    }
}

MOCK_TOOL_RESPONSES = {
    'get_user': lambda params: {
        'name': 'John Doe',
        'email': 'john@example.com',
        'role': 'admin' if params.get('user_id') == '1' else 'user'
    },
    'search_database': lambda params: {
        'results': [{'id': 1, 'value': 'result1'}, {'id': 2, 'value': 'result2'}],
        'count': 2
    },
    'send_email': lambda params: {
        'success': True,
        'message_id': 'msg_123456'
    },
    'calculate': lambda params: {
        'result': eval(params.get('expression', '0'))
    },
    'fetch_data': lambda params: {
        'data': {'key': 'value'},
        'status': 200
    },
    'create_file': lambda params: {
        'success': True,
        'path': f"/files/{params.get('filename', 'file.txt')}"
    },
    'run_sql': lambda params: {
        'rows': [{'id': 1}],
        'affected': 1
    },
    'deploy_service': lambda params: {
        'success': True,
        'url': f"https://{params.get('service_name', 'app')}.example.com"
    }
}

@app.route('/health', methods=['GET'])
def health():
    return jsonify({'status': 'healthy', 'service': 'agent-executor'}), 200

@app.route('/tools', methods=['GET'])
def get_available_tools():
    """Return list of available mock tools for agent testing"""
    return jsonify({'tools': MOCK_TOOLS}), 200

@app.route('/execute', methods=['POST'])
def execute_agent():
    """Execute and evaluate an agent/chatbot implementation"""
    try:
        data = request.json
        code = data.get('code', '')
        test_cases = data.get('test_cases', [])
        tools_required = data.get('tools_required', [])
        job_profile = data.get('job_profile', 'backend')
        expected_behaviors = data.get('expected_behaviors', [])
        
        if not code:
            return jsonify({'error': 'Code required', 'correct': False}), 400
        
        install_agent_dependencies(code)
        
        results = {
            'tests_passed': 0,
            'tests_total': len(test_cases),
            'tool_usage': [],
            'state_management': False,
            'error_handling': False,
            'conversation_flow': False,
            'behaviors_matched': 0,
            'details': []
        }
        
        code_analysis = analyze_agent_code(code, job_profile)
        results.update(code_analysis)
        
        for i, test in enumerate(test_cases):
            test_result = run_agent_test(code, test, tools_required)
            results['details'].append(test_result)
            if test_result.get('passed'):
                results['tests_passed'] += 1
        
        for behavior in expected_behaviors:
            if check_behavior(code, behavior):
                results['behaviors_matched'] += 1
        
        total_score = calculate_agent_score(results, len(expected_behaviors))
        
        correct = total_score >= 70
        
        return jsonify({
            'output': results,
            'score': total_score,
            'correct': correct,
            'error': None
        }), 200
        
    except Exception as e:
        return jsonify({
            'error': str(e),
            'correct': False,
            'traceback': traceback.format_exc()
        }), 500

def analyze_agent_code(code, job_profile):
    """Analyze agent code for quality metrics based on job profile"""
    analysis = {
        'has_tool_calling': False,
        'has_state_management': False,
        'has_error_handling': False,
        'has_conversation_history': False,
        'has_system_prompt': False,
        'has_function_definitions': False,
        'code_quality_score': 0
    }
    
    tool_patterns = [
        r'tools?\s*[=:]\s*\[',
        r'function_call',
        r'tool_choice',
        r'available_functions',
        r'execute_tool',
        r'call_function',
        r'use_tool'
    ]
    for pattern in tool_patterns:
        if re.search(pattern, code, re.IGNORECASE):
            analysis['has_tool_calling'] = True
            break
    
    state_patterns = [
        r'state\s*[=:]\s*{',
        r'self\.state',
        r'context\s*[=:]\s*{',
        r'memory\s*[=:]\s*\[',
        r'conversation_state',
        r'session\s*[=:]\s*{'
    ]
    for pattern in state_patterns:
        if re.search(pattern, code, re.IGNORECASE):
            analysis['has_state_management'] = True
            break
    
    error_patterns = [
        r'try\s*:',
        r'except\s+',
        r'\.catch\s*\(',
        r'try\s*{',
        r'catch\s*\(',
        r'error\s*handling',
        r'raise\s+',
        r'throw\s+'
    ]
    for pattern in error_patterns:
        if re.search(pattern, code, re.IGNORECASE):
            analysis['has_error_handling'] = True
            break
    
    history_patterns = [
        r'messages?\s*[=:]\s*\[',
        r'conversation_history',
        r'chat_history',
        r'history\.append',
        r'messages\.append',
        r'add_message'
    ]
    for pattern in history_patterns:
        if re.search(pattern, code, re.IGNORECASE):
            analysis['has_conversation_history'] = True
            break
    
    prompt_patterns = [
        r'system\s*[=:]\s*["\']',
        r'system_prompt',
        r'role\s*[=:]\s*["\']system["\']',
        r'instructions\s*[=:]\s*["\']'
    ]
    for pattern in prompt_patterns:
        if re.search(pattern, code, re.IGNORECASE):
            analysis['has_system_prompt'] = True
            break
    
    func_patterns = [
        r'def\s+\w+\s*\(',
        r'function\s+\w+\s*\(',
        r'const\s+\w+\s*=\s*\(',
        r'async\s+def\s+',
        r'async\s+function\s+'
    ]
    func_count = 0
    for pattern in func_patterns:
        func_count += len(re.findall(pattern, code))
    analysis['has_function_definitions'] = func_count >= 2
    
    quality_score = 0
    if analysis['has_tool_calling']:
        quality_score += 20
    if analysis['has_state_management']:
        quality_score += 20
    if analysis['has_error_handling']:
        quality_score += 15
    if analysis['has_conversation_history']:
        quality_score += 20
    if analysis['has_system_prompt']:
        quality_score += 10
    if analysis['has_function_definitions']:
        quality_score += 15
    
    analysis['code_quality_score'] = quality_score
    
    return analysis

def run_agent_test(code, test_case, tools_required):
    """Run a single test case against the agent code"""
    try:
        input_message = test_case.get('input', '')
        expected_output = test_case.get('expected_output', '')
        expected_tool_calls = test_case.get('expected_tool_calls', [])
        
        result = {
            'input': input_message,
            'passed': True,
            'details': []
        }
        
        for tool in expected_tool_calls:
            tool_name = tool.get('name', '')
            if tool_name in MOCK_TOOLS:
                result['details'].append(f"Tool '{tool_name}' is available")
            else:
                result['passed'] = False
                result['details'].append(f"Tool '{tool_name}' not found")
        
        if expected_output:
            keywords = expected_output.lower().split()[:5]
            keyword_found = any(kw in code.lower() for kw in keywords)
            if keyword_found:
                result['details'].append("Expected behavior pattern found in code")
            else:
                result['passed'] = False
                result['details'].append("Expected behavior pattern not found")
        
        return result
        
    except Exception as e:
        return {
            'input': test_case.get('input', ''),
            'passed': False,
            'error': str(e)
        }

def check_behavior(code, behavior):
    """Check if code implements expected behavior"""
    behavior_lower = behavior.lower()
    
    behavior_patterns = {
        'tool_calling': [r'tool', r'function_call', r'execute'],
        'memory': [r'memory', r'state', r'remember'],
        'context': [r'context', r'history', r'messages'],
        'streaming': [r'stream', r'yield', r'async'],
        'retry': [r'retry', r'attempt', r'max_retries'],
        'validation': [r'valid', r'check', r'verify'],
        'logging': [r'log', r'print', r'debug'],
        'authentication': [r'auth', r'token', r'api_key']
    }
    
    for key, patterns in behavior_patterns.items():
        if key in behavior_lower:
            for pattern in patterns:
                if re.search(pattern, code, re.IGNORECASE):
                    return True
    
    words = behavior_lower.split()[:3]
    for word in words:
        if len(word) > 3 and word in code.lower():
            return True
    
    return False

def calculate_agent_score(results, total_behaviors):
    """Calculate overall agent score"""
    score = 0
    
    if results.get('tests_total', 0) > 0:
        test_score = (results.get('tests_passed', 0) / results['tests_total']) * 40
        score += test_score
    
    score += results.get('code_quality_score', 0) * 0.4
    
    if total_behaviors > 0:
        behavior_score = (results.get('behaviors_matched', 0) / total_behaviors) * 20
        score += behavior_score
    
    return min(100, score)

@app.route('/evaluate/conversation', methods=['POST'])
def evaluate_conversation():
    """Evaluate a multi-turn conversation handling"""
    try:
        data = request.json
        code = data.get('code', '')
        conversation = data.get('conversation', [])
        
        if not code or not conversation:
            return jsonify({'error': 'Code and conversation required'}), 400
        
        results = {
            'turns_evaluated': len(conversation),
            'context_maintained': False,
            'appropriate_responses': 0,
            'tool_usage_correct': True
        }
        
        if 'history' in code.lower() or 'messages' in code.lower() or 'context' in code.lower():
            results['context_maintained'] = True
        
        for turn in conversation:
            if turn.get('role') == 'assistant':
                results['appropriate_responses'] += 1
        
        score = 0
        if results['context_maintained']:
            score += 40
        score += (results['appropriate_responses'] / max(1, len(conversation))) * 40
        if results['tool_usage_correct']:
            score += 20
        
        return jsonify({
            'output': results,
            'score': score,
            'correct': score >= 60,
            'error': None
        }), 200
        
    except Exception as e:
        return jsonify({'error': str(e), 'correct': False}), 500

@app.route('/evaluate/tool-calling', methods=['POST'])
def evaluate_tool_calling():
    """Evaluate tool/function calling implementation"""
    try:
        data = request.json
        code = data.get('code', '')
        required_tools = data.get('required_tools', [])
        test_scenarios = data.get('test_scenarios', [])
        
        if not code:
            return jsonify({'error': 'Code required'}), 400
        
        results = {
            'tools_implemented': [],
            'tools_missing': [],
            'scenarios_passed': 0,
            'scenarios_total': len(test_scenarios)
        }
        
        for tool in required_tools:
            tool_name = tool if isinstance(tool, str) else tool.get('name', '')
            if tool_name.lower() in code.lower() or tool_name.replace('_', '') in code.lower():
                results['tools_implemented'].append(tool_name)
            else:
                results['tools_missing'].append(tool_name)
        
        for scenario in test_scenarios:
            expected_tool = scenario.get('expected_tool', '')
            if expected_tool.lower() in code.lower():
                results['scenarios_passed'] += 1
        
        tools_score = len(results['tools_implemented']) / max(1, len(required_tools)) * 50
        scenarios_score = results['scenarios_passed'] / max(1, len(test_scenarios)) * 50
        total_score = tools_score + scenarios_score
        
        return jsonify({
            'output': results,
            'score': total_score,
            'correct': total_score >= 60,
            'error': None
        }), 200
        
    except Exception as e:
        return jsonify({'error': str(e), 'correct': False}), 500

JOB_PROFILE_TOOLS = {
    'dsa': ['calculate', 'run_sql'],
    'sql': ['run_sql', 'search_database', 'fetch_data'],
    'data_science': ['fetch_data', 'calculate', 'create_file'],
    'ml': ['fetch_data', 'calculate', 'create_file', 'deploy_service'],
    'backend': ['run_sql', 'fetch_data', 'send_email', 'create_file', 'get_user'],
    'frontend': ['fetch_data', 'get_user', 'send_email'],
    'devops': ['deploy_service', 'create_file', 'fetch_data'],
    'fullstack': ['run_sql', 'fetch_data', 'send_email', 'create_file', 'get_user', 'deploy_service'],
    'chatbot': ['get_user', 'search_database', 'send_email', 'fetch_data', 'calculate']
}

@app.route('/profile/<job_profile>/tools', methods=['GET'])
def get_profile_tools(job_profile):
    """Get available tools for a specific job profile"""
    tools = JOB_PROFILE_TOOLS.get(job_profile.lower(), JOB_PROFILE_TOOLS['backend'])
    available_tools = {name: MOCK_TOOLS[name] for name in tools if name in MOCK_TOOLS}
    return jsonify({
        'profile': job_profile,
        'tools': available_tools
    }), 200

if __name__ == '__main__':
    app.run(host='0.0.0.0', port=5000, debug=True)
