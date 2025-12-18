"""
Data Science Execution Service
Executes Python code with ML/DS libraries in isolated environment
"""
from flask import Flask, request, jsonify
import pandas as pd
import numpy as np
import os
import sys
from io import StringIO
import traceback
import json

app = Flask(__name__)

@app.route('/health', methods=['GET'])
def health():
    return jsonify({'status': 'healthy', 'service': 'ds-executor'}), 200

@app.route('/execute', methods=['POST'])
def execute_ds():
    """Execute Data Science Python code"""
    try:
        data = request.json
        code = data.get('code', '')
        dataset_url = data.get('dataset_url', '')
        dataset_path = data.get('dataset_path', '')
        allowed_libraries = data.get('allowed_libraries', 'pandas,numpy,scipy,scikit-learn,matplotlib,seaborn,xgboost').split(',')
        
        if not code:
            return jsonify({'error': 'Code required', 'correct': False}), 400
        
        # Create execution namespace with allowed libraries
        namespace = {
            'pd': pd,
            'numpy': np,
            '__builtins__': __builtins__
        }
        
        # Import additional libraries based on what's requested
        try:
            if 'sklearn' in code or 'scikit-learn' in code:
                from sklearn.model_selection import train_test_split
                from sklearn.ensemble import RandomForestClassifier
                from sklearn.metrics import accuracy_score, f1_score, precision_score, recall_score, mean_squared_error
                from sklearn.preprocessing import StandardScaler
                namespace['train_test_split'] = train_test_split
                namespace['RandomForestClassifier'] = RandomForestClassifier
                namespace['accuracy_score'] = accuracy_score
                namespace['f1_score'] = f1_score
                namespace['precision_score'] = precision_score
                namespace['recall_score'] = recall_score
                namespace['mean_squared_error'] = mean_squared_error
                namespace['StandardScaler'] = StandardScaler
        except ImportError:
            pass
        
        # Load dataset if provided
        try:
            if dataset_url:
                df = pd.read_csv(dataset_url)
                namespace['df'] = df
            elif dataset_path and os.path.exists(dataset_path):
                if dataset_path.endswith('.csv'):
                    df = pd.read_csv(dataset_path)
                elif dataset_path.endswith(('.json', '.jsonl')):
                    df = pd.read_json(dataset_path)
                else:
                    df = pd.read_pickle(dataset_path)
                namespace['df'] = df
        except Exception as e:
            return jsonify({
                'error': f'Dataset loading failed: {str(e)}',
                'correct': False
            }), 400
        
        # Capture output
        output_buffer = StringIO()
        old_stdout = sys.stdout
        
        try:
            sys.stdout = output_buffer
            
            # Execute user code
            exec(code, namespace)
            
            sys.stdout = old_stdout
            output_text = output_buffer.getvalue()
            
            # Extract results
            results = {
                'output': output_text,
                'accuracy': namespace.get('accuracy', None),
                'f1_score': namespace.get('f1_score', None),
                'precision': namespace.get('precision', None),
                'recall': namespace.get('recall', None),
                'rmse': namespace.get('rmse', None),
                'mae': namespace.get('mae', None),
                'r2': namespace.get('r2_score', None),
                'predictions': namespace.get('predictions', None),
                'model': str(namespace.get('model', None)) if namespace.get('model') else None
            }
            
            # Check if predictions meet thresholds
            accuracy_threshold = float(os.getenv('DS_ACCURACY_THRESHOLD', 0.85))
            f1_threshold = float(os.getenv('DS_F1_THRESHOLD', 0.80))
            
            correct = False
            if results.get('accuracy'):
                correct = results['accuracy'] >= accuracy_threshold
            elif results.get('f1_score'):
                correct = results['f1_score'] >= f1_threshold
            elif output_text:
                correct = True
            
            return jsonify({
                'output': results,
                'correct': correct,
                'error': None
            }), 200
            
        except Exception as e:
            sys.stdout = old_stdout
            return jsonify({
                'error': f'Execution failed: {str(e)}\n{traceback.format_exc()}',
                'correct': False
            }), 400

if __name__ == '__main__':
    app.run(host='0.0.0.0', port=5000, debug=True)
