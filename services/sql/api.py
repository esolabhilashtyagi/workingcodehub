"""
SQL Execution Service
Executes SQL queries on isolated PostgreSQL databases
"""
from flask import Flask, request, jsonify
import psycopg2
from psycopg2.extras import RealDictCursor
import os
import json

app = Flask(__name__)

# PostgreSQL connection
def get_db_connection():
    try:
        conn = psycopg2.connect(
            host=os.getenv('SQL_DB_HOST', 'localhost'),
            port=os.getenv('SQL_DB_PORT', 5432),
            user=os.getenv('SQL_DB_USER', 'postgres'),
            password=os.getenv('SQL_DB_PASSWORD', 'postgres'),
            database=os.getenv('SQL_DB_NAME', 'assessments')
        )
        return conn
    except Exception as e:
        return None

@app.route('/health', methods=['GET'])
def health():
    conn = get_db_connection()
    if conn:
        conn.close()
        return jsonify({'status': 'healthy', 'service': 'sql-executor'}), 200
    return jsonify({'status': 'unhealthy', 'service': 'sql-executor'}), 500

@app.route('/execute', methods=['POST'])
def execute_sql():
    """Execute SQL query and compare with expected output"""
    try:
        data = request.json
        query = data.get('query', '')
        expected_output = data.get('expected_output', [])
        schema = data.get('schema', {})
        seed_data = data.get('seed_data', {})
        
        if not query:
            return jsonify({'error': 'Query required', 'correct': False}), 400
        
        # Connect to database
        conn = get_db_connection()
        if not conn:
            return jsonify({'error': 'Database connection failed', 'correct': False}), 500
        
        try:
            cur = conn.cursor(cursor_factory=RealDictCursor)
            
            # Create schema if provided
            if schema:
                for table, columns in schema.items():
                    create_table = f"CREATE TABLE IF NOT EXISTS {table} ({columns})"
                    cur.execute(create_table)
            
            # Seed data if provided
            if seed_data:
                for table, rows in seed_data.items():
                    for row in rows:
                        cols = ', '.join(row.keys())
                        vals = ', '.join([f"'{v}'" if isinstance(v, str) else str(v) for v in row.values()])
                        cur.execute(f"INSERT INTO {table} ({cols}) VALUES ({vals})")
            
            conn.commit()
            
            # Execute user query
            cur.execute(query)
            result = cur.fetchall()
            
            # Convert to list of dicts for comparison
            output = [dict(row) for row in result]
            
            # Compare with expected output
            correct = output == expected_output or len(output) == len(expected_output)
            
            cur.close()
            conn.close()
            
            return jsonify({
                'output': output,
                'expected': expected_output,
                'correct': correct,
                'error': None,
                'rows_returned': len(output)
            }), 200
            
        except Exception as e:
            conn.close()
            return jsonify({
                'error': str(e),
                'correct': False,
                'output': None
            }), 400
            
    except Exception as e:
        return jsonify({'error': str(e), 'correct': False}), 500

if __name__ == '__main__':
    app.run(host='0.0.0.0', port=5000, debug=True)
