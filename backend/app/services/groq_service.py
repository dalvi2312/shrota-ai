"""
Groq Whisper API integration service.

Optimized for Romanized Hinglish (Hindi + English code-mixing) using Groq's
hosted `whisper-large-v3-turbo` model and intelligent prompt mimicry.
"""

import re
from typing import Optional
import httpx

from app.config import settings

# Groq OpenAI-compatible audio transcription endpoint
GROQ_TRANSCRIPTION_URL = "https://api.groq.com/openai/v1/audio/transcriptions"

# Whisper Turbo model hosted on Groq
WHISPER_TURBO_MODEL = "whisper-large-v3-turbo"

# Timeout for the Groq API request (seconds)
REQUEST_TIMEOUT = 120.0

# --------------------------------------------------------------------------- #
#  Hinglish Prompt Construction (Prompt Mimicry for Whisper)
# --------------------------------------------------------------------------- #

# Static Romanized Hinglish base prompt with domain & proper noun vocabulary
# Whisper mimics the script (Roman/Latin alphabet), spelling style, and vocabulary
# of the prompt as if it were the preceding transcript.
BASE_HINGLISH_PROMPT = (
    "Haan bhai, kya chal raha hai? Shrota AI pe FastAPI, React, MySQL, Python, Groq aur STT API chal rahe hain. "
    "Server slow kyun hai? Logs check karte hain. "
    "Kal 10 baje call rakhein? Haan, set kar do. "
    "Yeh samajh nahi aaya, bataoge? Sure, step by step samjhaata hoon. "
    "Payment ho gaya kya? Haan, UPI kar diya. "
    "Chai peene chalein? Haan, bahar milte hain. "
    "Budget kitna hai? Lagbhag ten thousand. "
    "Mic clear hai kya? Haan, audio thik hai. "
    "Record add karna hai. Query run kar lo. "
    "Free kab ho? Shaam 6 ke baad. "
    "API error kyun aaya? Token expire hoga. "
    "Launch ready hai? Bas testing baki hai. "
    "File kahan hai? Downloads mein dekho. "
    "Aur fast hoga kya? Haan, caching lagao. "
    "Update bheja kya? Haan, email kar diya. "
    "Thanks help ke liye! Koi baat nahi."
)




# Unicode regex to detect Devanagari characters (\u0900-\u097F)
DEVANAGARI_REGEX = re.compile(r"[\u0900-\u097F]")


def is_devanagari(text: str) -> bool:
    """Check if the text contains any Devanagari script characters."""
    if not text:
        return False
    return bool(DEVANAGARI_REGEX.search(text))


def extract_last_sentences(text: str, max_sentences: int = 2) -> str:
    """
    Extract the last 1–2 punctuated sentences from the previous transcript.
    Splits on sentence-ending punctuation ('.', '!', '?') or newlines.
    """
    if not text:
        return ""
    sentences = [
        s.strip()
        for s in re.split(r"(?<=[.!?])\s+|\n+", text.strip())
        if s.strip()
    ]
    if not sentences:
        return text.strip()
    return " ".join(sentences[-max_sentences:])


def build_hinglish_prompt(prev_transcript: Optional[str] = None) -> str:
    """
    Construct an optimized Hinglish prompt for Groq Whisper.

    Rules enforced:
    1. Base prompt in Roman script (Latin alphabet) forces Romanized output (e.g. 'kya kar rahe ho'
       instead of Devanagari 'क्या कर रहे हो').
    2. Proper noun & domain glossary included naturally (Shrota AI, FastAPI, React, MySQL, Groq, Python).
    3. Dynamic rolling prompt: appends the last 1–2 sentences of the previous chunk for continuity.
    4. Anti-drift protection: if the previous chunk contains Devanagari, it is discarded and falls
       back to the clean Romanized base prompt.
    5. Strict token limit: constrained to ~120-130 words max (safely below Whisper's 224-token limit).
    """
    # Fallback to base prompt if no previous text or if it drifted into Devanagari
    if not prev_transcript or is_devanagari(prev_transcript):
        return BASE_HINGLISH_PROMPT

    clean_prev = extract_last_sentences(prev_transcript, max_sentences=2)
    if not clean_prev:
        return BASE_HINGLISH_PROMPT

    # Combine base vocabulary with the rolling previous transcript context
    combined = f"{BASE_HINGLISH_PROMPT} {clean_prev}".strip()

    # Enforce word limit (130 words max ensures we stay well under 224 tokens)
    words = combined.split()
    if len(words) > 130:
        combined = " ".join(words[-130:])

    return combined


# --------------------------------------------------------------------------- #
#  Audio Transcription Function
# --------------------------------------------------------------------------- #

async def transcribe_audio(
    file_bytes: bytes,
    filename: str,
    content_type: str,
    prev_text: Optional[str] = None,
) -> dict:
    """
    Send an audio file to Groq Whisper (/audio/transcriptions) using `whisper-large-v3-turbo`,
    configured for Romanized Hinglish transcription.

    Args:
        file_bytes: Raw audio file content.
        filename: Original filename.
        content_type: MIME type of the audio file.
        prev_text: Optional previous chunk transcript for rolling continuity.

    Returns:
        Dict with keys ``text``, ``language``, and ``duration``.
    """
    if not settings.GROQ_API_KEY or settings.GROQ_API_KEY == "your_groq_api_key_here":
        raise RuntimeError(
            "GROQ_API_KEY is not configured. Please add your Groq API key to the .env file."
        )

    headers = {
        "Authorization": f"Bearer {settings.GROQ_API_KEY}",
    }

    # Clean MIME type (remove parameters like ;codecs=opus)
    clean_content_type = content_type.split(";")[0].strip() if content_type else "audio/webm"

    # Construct the optimized Hinglish prompt
    prompt = build_hinglish_prompt(prev_text)

    files = {
        "file": (filename, file_bytes, clean_content_type),
    }

    # Supporting API Parameters:
    # - model: "whisper-large-v3-turbo"
    # - language: "en" (biases Whisper to Roman script; do NOT set "hi")
    # - temperature: "0.0" (prevents hallucinations on pauses or noisy audio)
    # - prompt: Romanized Hinglish style mimicry prompt
    transcription_data = {
        "model": WHISPER_TURBO_MODEL,
        "prompt": prompt,
        "temperature": "0.0",
        "language": "en",
        "response_format": "verbose_json",
    }

    async with httpx.AsyncClient(timeout=REQUEST_TIMEOUT) as client:
        response = await client.post(
            GROQ_TRANSCRIPTION_URL,
            headers=headers,
            files=files,
            data=transcription_data,
        )

    if response.status_code != 200:
        try:
            error_detail = response.json().get("error", {}).get("message", response.text)
        except Exception:
            error_detail = response.text
        raise RuntimeError(
            f"Groq API error (HTTP {response.status_code}): {error_detail}"
        )

    result = response.json()

    return {
        "text": result.get("text", "").strip(),
        "language": result.get("language") or "en",
        "duration": result.get("duration"),
    }
