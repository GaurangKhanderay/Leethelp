#!/bin/bash

echo "Starting LeetHelp Development Environment..."
echo

# Check Node.js
echo "[1/4] Checking Node.js..."
if ! command -v node &> /dev/null; then
    echo "ERROR: Node.js not found. Please install Node.js 18+ from https://nodejs.org"
    exit 1
fi
echo "✓ Node.js found"

# Install dependencies
echo
echo "[2/4] Installing dashboard dependencies..."
cd dashboard
if [ ! -d "node_modules" ]; then
    npm install
    if [ $? -ne 0 ]; then
        echo "ERROR: Failed to install dependencies"
        exit 1
    fi
fi
echo "✓ Dependencies installed"

# Check environment
echo
echo "[3/4] Checking environment file..."
if [ ! -f ".env.local" ]; then
    echo "Creating .env.local from template..."
    cp env.example .env.local
    echo
    echo "⚠️  IMPORTANT: Please edit dashboard/.env.local with your Supabase credentials:"
    echo "   - NEXT_PUBLIC_SUPABASE_URL"
    echo "   - NEXT_PUBLIC_SUPABASE_ANON_KEY"
    echo
    echo "Press Enter after updating .env.local..."
    read
fi
echo "✓ Environment configured"

# Start server
echo
echo "[4/4] Starting development server..."
echo
echo "🚀 Dashboard will be available at: http://localhost:3000"
echo "📱 Load the extension from the 'extension' folder in Chrome"
echo
echo "Press Ctrl+C to stop the server"
echo

npm run dev
