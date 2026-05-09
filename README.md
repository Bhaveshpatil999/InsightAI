# InsightAI — Multi-Modal AI Summarizer & QA Chatbot

A full-stack AI-powered document analysis tool using **Groq API (LLaMA 3)**, featuring summarization, QA chatbot, sentiment analysis, quiz generation, flashcards, mind maps, translation, and more.

---

## Features
- **Multi-Modal Input**: PDF, DOCX, TXT, MP3, MP4, WAV, YouTube URL
- **Smart Summarization**: 6 modes (Bullets, Prose, Executive, One-Liner, Detailed, Academic)
- **QA Chatbot**: RAG-based chatbot using FAISS + sentence-transformers
- **Sentiment Analysis**: Positive/Negative/Neutral with emotion detection
- **Keyword & NER Extraction**: Top keywords, topics, named entities
- **Quiz Generator**: Auto MCQ from content with answer checking
- **Flashcard Generator**: Study flashcards from document content
- **Mind Map**: Visual topic hierarchy
- **Translation**: Summarize in 10+ languages
- **Export**: Download summary as PDF or DOCX
- **Text-to-Speech**: Read summary aloud via browser

---

## Setup

### 1. Get a FREE Groq API Key
Go to https://console.groq.com → Create account → Get API Key

### 2. Backend Setup
```bash
cd backend
python -m venv venv
# Windows:
venv\Scripts\activate
# Mac/Linux:
source venv/bin/activate

pip install -r requirements.txt
python -m spacy download en_core_web_sm

# Add your Groq API key
# Edit .env file: GROQ_API_KEY=your_key_here

uvicorn main:app --reload --port 8000
```

### 3. Frontend Setup
```bash
cd frontend
npm install
npm run dev
```

Open http://localhost:3000

---

## Project Structure
```
insightai/
├── backend/
│   ├── main.py          # FastAPI app & all endpoints
│   ├── groq_client.py   # Groq API wrapper
│   ├── parser.py        # PDF/DOCX/Audio/Video/YouTube parser
│   ├── summarizer.py    # Summarization with 6 modes
│   ├── qa_chain.py      # RAG QA with FAISS + sentence-transformers
│   ├── nlp_features.py  # Keywords, sentiment, quiz, flashcards, mindmap, translation
│   ├── export_utils.py  # PDF & DOCX export
│   └── requirements.txt
├── frontend/
│   ├── src/
│   │   ├── App.jsx      # Main React app (all tabs/features)
│   │   ├── api.js       # Axios API calls
│   │   ├── index.css    # Global styles
│   │   └── main.jsx
│   ├── index.html
│   ├── vite.config.js
│   └── package.json
└── README.md
```

---

## API Endpoints
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | /upload | Upload file, get summary + analytics |
| POST | /youtube | Process YouTube URL |
| POST | /ask | QA chatbot question |
| GET | /quiz/{session_id} | Generate quiz |
| GET | /flashcards/{session_id} | Generate flashcards |
| GET | /mindmap/{session_id} | Generate mind map |
| POST | /translate | Translate summary |
| POST | /export | Download PDF or DOCX |

---

## Notes for Audio/Video
- Whisper runs locally — first run downloads the model (~150MB)
- FFmpeg must be installed: https://ffmpeg.org/download.html
- YouTube processing requires yt-dlp + ffmpeg
