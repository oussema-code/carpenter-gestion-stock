#!/bin/bash

echo "========================================"
echo "   BAM Stock Management System"
echo "========================================"
echo ""
echo "Starting server..."
echo ""

# Change to script directory
cd "$(dirname "$0")"
cd server

# Check if Node.js is available
if ! command -v node &> /dev/null; then
    echo "ERROR: Node.js is not installed or not in PATH"
    echo ""
    echo "Please install Node.js from: https://nodejs.org"
    echo "Download the LTS version and install it."
    echo ""
    read -p "Press any key to exit..."
    exit 1
fi

# Start the server
echo "Server starting on port 5000..."
node server.js &
SERVER_PID=$!

# Wait for server to start
sleep 5

# Open browser (try different commands for different systems)
echo "Opening application..."
if command -v xdg-open &> /dev/null; then
    xdg-open http://localhost:5000
elif command -v open &> /dev/null; then
    open http://localhost:5000
else
    echo "Please open http://localhost:5000 in your browser"
fi

echo ""
echo "========================================"
echo "Application is running!"
echo ""
echo "Server: http://localhost:5000"
echo ""
echo "Press Ctrl+C to stop the server."
echo "========================================"
echo ""

# Wait for server process
wait $SERVER_PID