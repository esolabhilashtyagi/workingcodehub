#!/bin/bash

# Build the frontend first
echo "Building frontend..."
cd frontend
if [ ! -d "node_modules" ]; then
    npm install
fi
npm run build
cd ..

# Start the Flask server (serves both API and frontend)
echo "Starting server..."
cd backend
python app.py
