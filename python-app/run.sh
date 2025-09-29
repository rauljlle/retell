#!/bin/bash

# Script to run FastAPI application with Supabase

echo "🚀 Starting FastAPI Supabase Boilerplate..."

# Check if virtual environment exists
if [ ! -d "venv" ]; then
    echo "❌ Virtual environment not found. Run first:"
    echo "   python3 -m venv venv"
    echo "   source venv/bin/activate"
    echo "   pip install -r requirements.txt"
    exit 1
fi

# Check if .env file exists
if [ ! -f ".env" ]; then
    echo "❌ .env file not found. Create one based on .env.example"
    exit 1
fi

# Check if Supabase credentials are configured
if grep -q "your_supabase_project_url_here" .env || grep -q "your_supabase_anon_key_here" .env; then
    echo "⚠️  WARNING: Configure Supabase credentials in .env file before continuing"
    echo "   - SUPABASE_URL: Your Supabase project URL"
    echo "   - SUPABASE_KEY: Your project's anonymous key"
    exit 1
fi

echo "✅ Environment configured correctly"
echo "📦 Installing/updating dependencies..."
./venv/bin/pip install -r requirements.txt

echo "🌐 Starting FastAPI server..."
echo "📖 Access documentation at: http://localhost:8000/docs"
echo "⏹️  To stop server, press Ctrl+C"

# Run the application
./venv/bin/uvicorn main:app --reload --host 0.0.0.0 --port 8000