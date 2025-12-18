"""
Dataset Storage Service
Handles upload and download of datasets for assessments
"""
from flask import Flask, request, jsonify, send_file
import os
import json
from werkzeug.utils import secure_filename
import uuid

app = Flask(__name__)
UPLOAD_FOLDER = os.getenv('DATASET_STORAGE_PATH', './datasets')
MAX_SIZE = int(os.getenv('DATASET_MAX_SIZE_MB', 500)) * 1024 * 1024

os.makedirs(UPLOAD_FOLDER, exist_ok=True)

@app.route('/health', methods=['GET'])
def health():
    return jsonify({'status': 'healthy', 'service': 'dataset-storage'}), 200

@app.route('/upload', methods=['POST'])
def upload_dataset():
    """Upload dataset file"""
    try:
        if 'file' not in request.files:
            return jsonify({'error': 'No file provided'}), 400
        
        file = request.files['file']
        if file.filename == '':
            return jsonify({'error': 'Empty filename'}), 400
        
        # Check file size
        file.seek(0, os.SEEK_END)
        size = file.tell()
        if size > MAX_SIZE:
            return jsonify({'error': f'File too large (max {MAX_SIZE / 1024 / 1024}MB)'}), 413
        file.seek(0)
        
        # Generate unique filename
        ext = os.path.splitext(file.filename)[1]
        filename = f"{uuid.uuid4()}{ext}"
        filepath = os.path.join(UPLOAD_FOLDER, filename)
        
        file.save(filepath)
        
        return jsonify({
            'dataset_id': filename,
            'url': f'/download/{filename}',
            'size': size
        }), 201
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/download/<dataset_id>', methods=['GET'])
def download_dataset(dataset_id):
    """Download dataset file"""
    try:
        filename = secure_filename(dataset_id)
        filepath = os.path.join(UPLOAD_FOLDER, filename)
        
        if not os.path.exists(filepath):
            return jsonify({'error': 'Dataset not found'}), 404
        
        return send_file(filepath, as_attachment=True)
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/list', methods=['GET'])
def list_datasets():
    """List all uploaded datasets"""
    try:
        datasets = []
        for file in os.listdir(UPLOAD_FOLDER):
            filepath = os.path.join(UPLOAD_FOLDER, file)
            size = os.path.getsize(filepath)
            datasets.append({
                'id': file,
                'name': file,
                'size': size,
                'url': f'/download/{file}'
            })
        
        return jsonify({'datasets': datasets}), 200
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/delete/<dataset_id>', methods=['DELETE'])
def delete_dataset(dataset_id):
    """Delete a dataset"""
    try:
        filename = secure_filename(dataset_id)
        filepath = os.path.join(UPLOAD_FOLDER, filename)
        
        if not os.path.exists(filepath):
            return jsonify({'error': 'Dataset not found'}), 404
        
        os.remove(filepath)
        return jsonify({'message': 'Dataset deleted'}), 200
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500

if __name__ == '__main__':
    app.run(host='0.0.0.0', port=5000, debug=True)
