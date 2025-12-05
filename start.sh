#!/bin/bash

# Start Python backend in the background
echo "Starting Python backend on port 8000..."
cd backend && python app.py &
BACKEND_PID=$!
cd ..

# Give backend a moment to start
sleep 2

# Start Node.js frontend/proxy server
echo "Starting frontend server on port 5000..."
NODE_ENV=development tsx server/index.ts

# Clean up backend process on exit
trap "kill $BACKEND_PID 2>/dev/null" EXIT
