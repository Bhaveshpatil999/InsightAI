import os
from groq import Groq
from dotenv import load_dotenv

load_dotenv()

api_key = os.getenv("GROQ_API_KEY")
if not api_key:
    raise ValueError("GROQ_API_KEY not set in .env file")

client = Groq(api_key=api_key)

def call_groq(prompt: str, system: str = "You are a helpful AI assistant.", model: str = "llama-3.3-70b-versatile", max_tokens: int = 2048) -> str:
    try:
        response = client.chat.completions.create(
            model=model,
            messages=[
                {"role": "system", "content": system},
                {"role": "user", "content": prompt}
            ],
            max_tokens=max_tokens,
            temperature=0.7
        )
        return response.choices[0].message.content
    except Exception as e:
        raise RuntimeError(f"Groq API error: {str(e)}")

def call_groq_json(prompt: str, system: str) -> str:
    json_system = system + "\n\nYou MUST respond with valid JSON only. No preamble, no markdown backticks, no explanation. Just raw JSON."
    return call_groq(prompt, system=json_system, max_tokens=2048)

def call_groq_chat(messages: list, system: str, max_tokens: int = 1000) -> str:
    try:
        all_messages = [{"role": "system", "content": system}] + messages
        response = client.chat.completions.create(
            model="llama-3.3-70b-versatile",
            messages=all_messages,
            max_tokens=max_tokens,
            temperature=0.7
        )
        return response.choices[0].message.content
    except Exception as e:
        raise RuntimeError(f"Groq API error: {str(e)}")
