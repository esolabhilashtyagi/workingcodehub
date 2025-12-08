#!/bin/bash

# Start the Python backend in the background
cd backend
python app.py &
BACKEND_PID=$!
cd ..

# Wait for backend to start
sleep 2

# Install frontend dependencies if needed
cd frontend
if [ ! -d "node_modules" ]; then
    npm install
fi

# Start the frontend
npm run dev
