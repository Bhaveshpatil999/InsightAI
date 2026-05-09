#!/bin/bash
echo "========================================"
echo "  InsightAI - Setup Script (Mac/Linux)"
echo "========================================"

echo ""
echo "[1/4] Setting up Python backend..."
cd backend
python3 -m venv venv
source venv/bin/activate
pip install -r requirements.txt
python -m spacy download en_core_web_sm

echo ""
echo "[2/4] Setting up frontend..."
cd ../frontend
npm install

echo ""
echo "========================================"
echo "  Setup complete!"
echo "  1. Edit backend/.env with your Groq API key"
echo "  2. Run: cd backend && source venv/bin/activate && uvicorn main:app --reload"
echo "  3. In another terminal: cd frontend && npm run dev"
echo "  4. Open http://localhost:3000"
echo "========================================"
