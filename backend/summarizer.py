from groq_client import call_groq

SUMMARY_MODES = {
    "bullets": "Summarize the text in clear bullet points. Use - for each bullet. Cover all key ideas.",
    "prose": "Write a comprehensive paragraph summary covering all major points.",
    "executive": "Write a 3-sentence executive summary: topic, key findings, conclusion.",
    "oneliner": "Summarize the entire text in exactly one clear, informative sentence.",
    "detailed": "Write a detailed structured summary with sections: Overview, Key Points, Important Details, Conclusion.",
    "academic": "Write an academic abstract: main argument, methodology, findings, and implications.",
}

def summarize_chunks(text: str, mode: str = "bullets", language: str = "English") -> str:
    instruction = SUMMARY_MODES.get(mode, SUMMARY_MODES["bullets"])
    lang_note = f"\n\nIMPORTANT: Your entire response MUST be in {language} only." if language != "English" else ""
    system = f"You are an expert summarizer. {instruction}{lang_note}"

    # If text is short enough, summarize directly
    if len(text) <= 12000:
        return call_groq(f"Summarize this text:\n\n{text}", system=system, max_tokens=1500)

    # For long texts: chunk → summarize each → combine
    chunk_size = 10000
    chunks = [text[i:i+chunk_size] for i in range(0, min(len(text), 50000), chunk_size)]
    partials = []
    for chunk in chunks[:5]:
        s = call_groq(f"Summarize this section in bullet points:\n\n{chunk}",
                      system="You are a summarizer. Use bullet points with -", max_tokens=600)
        partials.append(s)

    combined = "\n\n".join(partials)
    return call_groq(f"Combine these partial summaries into one final cohesive summary:\n\n{combined}",
                     system=system, max_tokens=1500)
