"""
Groq-powered QA — no local embeddings, no faiss, no scipy.
Uses smart chunking + Groq LLaMA for retrieval and answering.
"""
from groq_client import call_groq_chat


def chunk_text(text: str, chunk_size: int = 800) -> list:
    """Split text into chunks by paragraphs."""
    paragraphs = [p.strip() for p in text.split("\n\n") if p.strip()]
    chunks = []
    current = ""
    for para in paragraphs:
        if len(current) + len(para) < chunk_size:
            current += "\n\n" + para
        else:
            if current:
                chunks.append(current.strip())
            current = para
    if current:
        chunks.append(current.strip())
    return chunks or [text[:4000]]


def build_index(text: str) -> dict:
    """Store text chunks for Groq-based retrieval."""
    chunks = chunk_text(text)
    return {"chunks": chunks, "full_text": text[:15000]}


def find_relevant_chunks(question: str, chunks: list, top_k: int = 4) -> str:
    """Simple keyword-based relevance scoring to pick best chunks."""
    q_words = set(question.lower().split())
    scored = []
    for chunk in chunks:
        chunk_words = set(chunk.lower().split())
        score = len(q_words & chunk_words)
        scored.append((score, chunk))
    scored.sort(key=lambda x: x[0], reverse=True)
    top = [c for _, c in scored[:top_k]]
    return "\n\n---\n\n".join(top)


def answer_question(question: str, index_data: dict, chat_history: list = None) -> str:
    chunks = index_data.get("chunks", [])
    if not chunks:
        return "No document loaded. Please upload a document first."

    context = find_relevant_chunks(question, chunks)

    system = """You are a helpful document assistant. Answer questions based ONLY on the provided document context.
If the answer is not found in the context, say "I couldn't find that information in the document."
Be concise, accurate and cite specific parts when relevant."""

    messages = []
    if chat_history:
        for msg in chat_history[-6:]:
            messages.append({"role": msg["role"], "content": msg["content"]})

    messages.append({
        "role": "user",
        "content": f"Document context:\n{context}\n\nQuestion: {question}"
    })

    return call_groq_chat(messages, system=system, max_tokens=800)
