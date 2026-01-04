#!/usr/bin/env python3
"""
Test script for SQLAI.ai integration
Run this to test the SQL question generation feature
"""

import requests
import json

# Configuration
BASE_URL = "http://localhost:5000"  # Update if your backend runs on different port

def test_generate_sql_question():
    """Test generating a SQL question using SQLAI.ai"""

    payload = {
        "prompt": "Create an intermediate SQL interview question involving JOINs and GROUP BY",
        "engine": "postgres",
        "difficulty": "intermediate",
        "category": "SQL Interview",
        "points": 100,
        "created_by": "test_script"
    }

    try:
        response = requests.post(f"{BASE_URL}/api/questions/generate-sql", json=payload)
        print(f"Status Code: {response.status_code}")

        if response.status_code == 201:
            result = response.json()
            print("✅ SQL Question Generated Successfully!")
            print(f"Question ID: {result['id']}")
            print(f"Title: {result['question']['title']}")
            print(f"Description: {result['question']['description']}")
            print(f"Correct SQL: {result['question']['correct_sql']}")
            return result['id']
        else:
            print(f"❌ Failed to generate question: {response.text}")
            return None

    except Exception as e:
        print(f"❌ Error: {e}")
        return None

def test_explain_sql(question_id):
    """Test getting SQL explanation for a generated question"""

    try:
        response = requests.post(f"{BASE_URL}/api/questions/{question_id}/explain-sql")
        print(f"\nStatus Code: {response.status_code}")

        if response.status_code == 200:
            result = response.json()
            print("✅ SQL Explanation Generated Successfully!")
            print(f"SQL Query: {result['sql_query']}")
            print(f"Explanation: {result.get('explanation', 'No explanation available')}")
        else:
            print(f"❌ Failed to get explanation: {response.text}")

    except Exception as e:
        print(f"❌ Error: {e}")

def test_sql_evaluation():
    """Test SQL answer evaluation"""
    print("\n🔍 Note: SQL evaluation testing requires:")
    print("1. Docker services running (docker-compose up -d)")
    print("2. A generated SQL question in the database")
    print("3. Proper test database setup")

if __name__ == "__main__":
    print("🧪 Testing SQLAI.ai Integration")
    print("=" * 50)

    # Test 1: Generate SQL Question
    print("\n1️⃣ Testing SQL Question Generation...")
    question_id = test_generate_sql_question()

    if question_id:
        # Test 2: Get SQL Explanation
        print("\n2️⃣ Testing SQL Explanation...")
        test_explain_sql(question_id)

    # Test 3: Evaluation Info
    print("\n3️⃣ SQL Evaluation Testing...")
    test_sql_evaluation()

    print("\n" + "=" * 50)
    print("🎉 Testing complete!")
    print("\n📝 Next steps:")
    print("- Add your SQLAI_API_KEY to backend/.env")
    print("- Start the backend: python backend/app.py")
    print("- Run this test script")
    print("- Integrate frontend to call these endpoints")