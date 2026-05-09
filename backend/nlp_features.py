import json
import re
from groq_client import call_groq, call_groq_json


def extract_keywords(text: str) -> dict:
    prompt = f"""Analyze this text and extract:
1. Top 10 keywords (important words/phrases)
2. Named entities: people, places, organizations, dates
3. Main topics (3-5 themes)

Text: {text[:5000]}

Respond ONLY with this JSON (no markdown, no explanation):
{{"keywords":["kw1","kw2"],"entities":{{"people":[],"places":[],"organizations":[],"dates":[]}},"topics":["t1","t2"]}}"""
    try:
        raw = call_groq_json(prompt, "You are an NLP expert. Return valid JSON only.")
        raw = re.sub(r'```json|```', '', raw).strip()
        return json.loads(raw)
    except Exception:
        words = re.findall(r'\b[a-zA-Z]{5,}\b', text.lower())
        stop = {"which","about","their","there","these","those","would","could","should","being","having","doing","with","from","that","this","were","have","been","will","they"}
        from collections import Counter
        freq = Counter(w for w in words if w not in stop)
        return {"keywords":[w for w,_ in freq.most_common(10)],"entities":{"people":[],"places":[],"organizations":[],"dates":[]},"topics":["General Content"]}


def analyze_sentiment(text: str) -> dict:
    prompt = f"""Analyze the sentiment of this text.

Text: {text[:4000]}

Respond ONLY with this JSON:
{{"overall":"positive","score":72,"positive_percent":72,"negative_percent":10,"neutral_percent":18,"emotions":["informative","confident"],"tone":"professional","explanation":"The text has a mostly positive and informative tone."}}"""
    try:
        raw = call_groq_json(prompt, "You are a sentiment analysis expert. Return valid JSON only.")
        raw = re.sub(r'```json|```', '', raw).strip()
        return json.loads(raw)
    except Exception:
        return {"overall":"neutral","score":50,"positive_percent":40,"negative_percent":20,"neutral_percent":40,"emotions":["neutral"],"tone":"neutral","explanation":"Could not analyze sentiment."}


def generate_quiz(text: str, num_questions: int = 5) -> list:
    prompt = f"""Create exactly {num_questions} multiple-choice quiz questions from this text.

Text: {text[:6000]}

Respond ONLY with a JSON array (no markdown):
[{{"question":"Q?","options":["A) opt1","B) opt2","C) opt3","D) opt4"],"correct":"A","explanation":"reason"}}]"""
    try:
        raw = call_groq_json(prompt, "You are an educator. Return valid JSON array only.")
        raw = re.sub(r'```json|```', '', raw).strip()
        return json.loads(raw)
    except Exception:
        return []


def generate_flashcards(text: str, num_cards: int = 8) -> list:
    prompt = f"""Create {num_cards} study flashcards from this text.

Text: {text[:6000]}

Respond ONLY with a JSON array (no markdown):
[{{"front":"Term or question","back":"Definition or answer"}}]"""
    try:
        raw = call_groq_json(prompt, "You are an educator. Return valid JSON array only.")
        raw = re.sub(r'```json|```', '', raw).strip()
        return json.loads(raw)
    except Exception:
        return []


def generate_mindmap(text: str) -> dict:
    prompt = f"""Create a mind map structure from this text with a center topic and 4-6 branches.

Text: {text[:5000]}

Respond ONLY with this JSON (no markdown):
{{"center":"Main Topic","branches":[{{"topic":"Branch 1","subtopics":["sub1","sub2","sub3"]}}]}}"""
    try:
        raw = call_groq_json(prompt, "You are a mind-mapping expert. Return valid JSON only.")
        raw = re.sub(r'```json|```', '', raw).strip()
        return json.loads(raw)
    except Exception:
        return {"center":"Document","branches":[{"topic":"Content","subtopics":["Key points"]}]}


def translate_text(text: str, target_language: str) -> str:
    system = f"You are a professional translator. Translate accurately to {target_language}. Preserve meaning and formatting."
    return call_groq(f"Translate this to {target_language}:\n\n{text[:8000]}", system=system, max_tokens=2000)


def detect_language(text: str) -> str:
    try:
        from langdetect import detect
        code = detect(text[:500])
        lang_map = {"en":"English","hi":"Hindi","mr":"Marathi","es":"Spanish","fr":"French","de":"German","zh-cn":"Chinese","ja":"Japanese","ar":"Arabic","pt":"Portuguese","ru":"Russian","it":"Italian"}
        return lang_map.get(code, code.upper())
    except Exception:
        return "English"
