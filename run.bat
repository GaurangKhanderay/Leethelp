@echo off
echo Starting LeetHelp Development Environment...
echo.

echo [1/4] Checking Node.js...
node --version >nul 2>&1
if %errorlevel% neq 0 (
    echo ERROR: Node.js not found. Please install Node.js 18+ from https://nodejs.org
    pause
    exit /b 1
)
echo ✓ Node.js found

echo.
echo [2/4] Installing dashboard dependencies...
cd dashboard
if not exist node_modules (
    npm install
    if %errorlevel% neq 0 (
        echo ERROR: Failed to install dependencies
        pause
        exit /b 1
    )
)
echo ✓ Dependencies installed

echo.
echo [3/4] Checking environment file...
if not exist .env.local (
    echo Creating .env.local from template...
    copy env.example .env.local >nul
    echo.
    echo ⚠️  IMPORTANT: Please edit dashboard\.env.local with your Supabase credentials:
    echo    - NEXT_PUBLIC_SUPABASE_URL
    echo    - NEXT_PUBLIC_SUPABASE_ANON_KEY
    echo.
    echo Press any key after updating .env.local...
    pause >nul
)
echo ✓ Environment configured

echo.
echo [4/4] Starting development server...
echo.
echo 🚀 Dashboard will be available at: http://localhost:3000
echo 📱 Load the extension from the 'extension' folder in Chrome
echo.
echo Press Ctrl+C to stop the server
echo.

npm run dev
