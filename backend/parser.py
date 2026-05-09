import io
import os
import tempfile
import pdfplumber
from docx import Document
from fastapi import UploadFile


async def parse_file(file: UploadFile) -> str:
    content = await file.read()
    filename = file.filename.lower()

    if filename.endswith(".pdf"):
        return parse_pdf(content)
    elif filename.endswith(".docx"):
        return parse_docx(content)
    elif filename.endswith(".txt"):
        return content.decode("utf-8", errors="ignore")
    elif filename.endswith((".mp3", ".mp4", ".wav", ".m4a", ".webm")):
        return await parse_audio(content, filename)
    else:
        raise ValueError(f"Unsupported file type. Please upload PDF, DOCX, TXT, MP3, or MP4.")


def parse_pdf(content: bytes) -> str:
    text_parts = []
    with pdfplumber.open(io.BytesIO(content)) as pdf:
        for page in pdf.pages:
            text = page.extract_text()
            if text:
                text_parts.append(text)
    result = "\n\n".join(text_parts)
    if not result.strip():
        raise ValueError("Could not extract text from PDF. It may be a scanned/image PDF.")
    return result


def parse_docx(content: bytes) -> str:
    doc = Document(io.BytesIO(content))
    paragraphs = [p.text for p in doc.paragraphs if p.text.strip()]
    return "\n\n".join(paragraphs)


async def parse_audio(content: bytes, filename: str) -> str:
    try:
        from groq_client import client
        import subprocess

        ext = os.path.splitext(filename)[1].lower() or ".mp3"
        
        # Save input file
        with tempfile.NamedTemporaryFile(suffix=ext, delete=False, prefix="in_") as tmp:
            tmp.write(content)
            input_path = tmp.name

        try:
            if ext == ".mp3":
                # MP3: send directly to Groq, no FFmpeg needed
                send_path = input_path
                converted = False
            else:
                # Video: convert to mp3 first
                send_path = input_path + "_out.mp3"
                converted = True
                r = subprocess.run(
                    ["ffmpeg", "-i", input_path, "-ar", "16000", "-ac", "1", "-b:a", "64k", "-y", send_path],
                    capture_output=True, text=True, timeout=120
                )
                if r.returncode != 0:
                    raise ValueError(f"FFmpeg failed: {r.stderr[-300:]}")

            # Send to Groq Whisper
            with open(send_path, "rb") as af:
                result = client.audio.transcriptions.create(
                    model="whisper-large-v3",
                    file=af,
                    response_format="text"
                )
            text = result if isinstance(result, str) else result.text
            if not text or len(text.strip()) < 5:
                raise ValueError("Transcription was empty.")
            return text

        finally:
            if os.path.exists(input_path):
                os.unlink(input_path)
            if converted and os.path.exists(send_path):
                os.unlink(send_path)

    except ValueError:
        raise
    except Exception as e:
        raise ValueError(f"Audio processing failed: {str(e)}")


async def parse_youtube(url: str) -> str:
    """Download audio from YouTube and transcribe via Groq Whisper API."""
    try:
        import yt_dlp
        from groq_client import client
        with tempfile.TemporaryDirectory() as tmpdir:
            output_path = os.path.join(tmpdir, "audio.%(ext)s")
            ydl_opts = {
                "format": "bestaudio/best",
                "outtmpl": output_path,
                "postprocessors": [{"key": "FFmpegExtractAudio", "preferredcodec": "mp3"}],
                "quiet": True,
            }
            with yt_dlp.YoutubeDL(ydl_opts) as ydl:
                ydl.download([url])
            audio_file_path = os.path.join(tmpdir, "audio.mp3")
            with open(audio_file_path, "rb") as af:
                transcription = client.audio.transcriptions.create(
                    model="whisper-large-v3",
                    file=af,
                    response_format="text"
                )
            return transcription if isinstance(transcription, str) else transcription.text
    except Exception as e:
        raise ValueError(f"YouTube processing failed: {str(e)}")
