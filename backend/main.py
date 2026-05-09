import os
from fastapi import FastAPI, UploadFile, File, Form, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import Response
from pydantic import BaseModel
from typing import Optional

from parser import parse_file, parse_youtube
from summarizer import summarize_chunks
from qa_chain import build_index, answer_question
from nlp_features import extract_keywords, analyze_sentiment, generate_quiz, generate_flashcards, generate_mindmap, translate_text, detect_language
from export_utils import export_pdf, export_docx

app = FastAPI(title="InsightAI API", version="2.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://localhost:5173", "http://127.0.0.1:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

sessions: dict = {}


class QuestionRequest(BaseModel):
    question: str
    session_id: str
    chat_history: Optional[list] = []

class TranslateRequest(BaseModel):
    text: str
    target_language: str

class YouTubeRequest(BaseModel):
    url: str
    mode: str = "bullets"
    language: str = "English"

class ExportRequest(BaseModel):
    summary: str
    title: str = "Document Summary"
    format: str = "pdf"


@app.get("/")
def root():
    return {"status": "InsightAI API running", "version": "2.0.0"}


@app.post("/upload")
async def upload_and_process(
    file: UploadFile = File(...),
    mode: str = Form("bullets"),
    language: str = Form("English"),
    session_id: str = Form("default")
):
    try:
        text = await parse_file(file)
        if not text or len(text.strip()) < 30:
            raise HTTPException(status_code=400, detail="Could not extract text from file.")

        detected_lang = detect_language(text)
        summary = summarize_chunks(text, mode=mode, language=language)
        keywords_data = extract_keywords(text)
        sentiment_data = analyze_sentiment(text)
        index_data = build_index(text)

        sessions[session_id] = {
            "text": text, "summary": summary,
            "index_data": index_data, "filename": file.filename,
            "chat_history": []
        }

        return {
            "success": True,
            "summary": summary,
            "keywords": keywords_data,
            "sentiment": sentiment_data,
            "detected_language": detected_lang,
            "word_count": len(text.split()),
            "char_count": len(text),
            "filename": file.filename,
            "session_id": session_id
        }
    except HTTPException:
        raise
    except Exception as e:
        import traceback
        error_detail = traceback.format_exc()
        print("FULL ERROR:", error_detail)
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/youtube")
async def process_youtube(req: YouTubeRequest):
    try:
        text = await parse_youtube(req.url)
        summary = summarize_chunks(text, mode=req.mode, language=req.language)
        keywords_data = extract_keywords(text)
        sentiment_data = analyze_sentiment(text)
        index_data = build_index(text)
        sid = "yt_session"
        sessions[sid] = {"text": text, "summary": summary, "index_data": index_data, "filename": req.url, "chat_history": []}
        return {"success": True, "summary": summary, "keywords": keywords_data, "sentiment": sentiment_data,
                "word_count": len(text.split()), "session_id": sid}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/ask")
def ask_question(req: QuestionRequest):
    session = sessions.get(req.session_id)
    if not session:
        raise HTTPException(status_code=404, detail="Session not found. Please upload a document first.")
    answer = answer_question(req.question, session["index_data"], req.chat_history)
    session["chat_history"].append({"role": "user", "content": req.question})
    session["chat_history"].append({"role": "assistant", "content": answer})
    return {"answer": answer}


@app.get("/quiz/{session_id}")
def get_quiz(session_id: str, num_questions: int = 5):
    session = sessions.get(session_id)
    if not session:
        raise HTTPException(status_code=404, detail="Session not found.")
    return {"quiz": generate_quiz(session["text"], num_questions)}


@app.get("/flashcards/{session_id}")
def get_flashcards(session_id: str, num_cards: int = 8):
    session = sessions.get(session_id)
    if not session:
        raise HTTPException(status_code=404, detail="Session not found.")
    return {"flashcards": generate_flashcards(session["text"], num_cards)}


@app.get("/mindmap/{session_id}")
def get_mindmap(session_id: str):
    session = sessions.get(session_id)
    if not session:
        raise HTTPException(status_code=404, detail="Session not found.")
    return {"mindmap": generate_mindmap(session["text"])}


@app.post("/translate")
def translate(req: TranslateRequest):
    return {"translated": translate_text(req.text, req.target_language)}


@app.post("/export")
def export_summary(req: ExportRequest):
    if req.format == "pdf":
        data = export_pdf(req.summary, title=req.title)
        return Response(content=data, media_type="application/pdf",
                        headers={"Content-Disposition": 'attachment; filename="summary.pdf"'})
    elif req.format == "docx":
        data = export_docx(req.summary, title=req.title)
        return Response(content=data,
                        media_type="application/vnd.openxmlformats-officedocument.wordprocessingml.document",
                        headers={"Content-Disposition": 'attachment; filename="summary.docx"'})
    raise HTTPException(status_code=400, detail="Format must be pdf or docx")
