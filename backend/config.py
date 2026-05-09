import os

GROQ_API_KEY = os.getenv("GROQ_API_KEY", "your_groq_api_key_here")
GROQ_MODEL = "llama3-70b-8192"
GROQ_WHISPER_MODEL = "whisper-large-v3"
CHUNK_SIZE = 800
CHUNK_OVERLAP = 100
MAX_UPLOAD_SIZE = 100 * 1024 * 1024  # 100MB
UPLOAD_DIR = "uploads"
os.makedirs(UPLOAD_DIR, exist_ok=True)
