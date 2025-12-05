#!/bin/bash

# Kill any existing processes on our ports
pkill -f "python.*app.py" 2>/dev/null || true
pkill -f "tsx.*server" 2>/dev/null || true
sleep 1

# Start Python backend
echo "🐍 Starting Python backend on port 8000..."
cd backend
python3 app.py &
BACKEND_PID=$!
cd ..

# Wait for backend to be ready
echo "⏳ Waiting for backend to start..."
for i in {1..10}; do
    if curl -s http://127.0.0.1:8000/api/health > /dev/null 2>&1; then
        echo "✓ Backend is ready!"
        break
    fi
    sleep 1
done

# Start Node.js frontend
echo "⚛️  Starting frontend on port 5000..."
NODE_ENV=development npx tsx server/index.ts

# Cleanup on exit
trap "kill $BACKEND_PID 2>/dev/null" EXIT
