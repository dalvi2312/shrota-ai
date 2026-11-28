"""
Groq Whisper API integration service.

Translates and transcribes audio from any spoken language (e.g. Hindi, English,
Hinglish, Spanish, etc.) into fluent English text only, using Groq's hosted Whisper models.
"""

import httpx

from app.config import settings

# Groq OpenAI-compatible audio endpoints
GROQ_TRANSLATION_URL = "https://api.groq.com/openai/v1/audio/translations"
GROQ_TRANSCRIPTION_URL = "https://api.groq.com/openai/v1/audio/transcriptions"

# Whisper models hosted on Groq
WHISPER_TRANSLATE_MODEL = "whisper-large-v3"
WHISPER_TURBO_MODEL = "whisper-large-v3-turbo"

# Timeout for the Groq API request (seconds)
REQUEST_TIMEOUT = 120.0


async def transcribe_audio(
    file_bytes: bytes,
    filename: str,
    content_type: str,
) -> dict:
    """
    Send an audio file to Groq Whisper to produce an English-only text translation/transcription.

    The user may speak in multiple languages (e.g., Hindi, English, Hinglish, French, etc.),
    and the output text will always be in English.

    Args:
        file_bytes: Raw audio file content.
        filename: Original filename (used by the API for format detection).
        content_type: MIME type of the audio file.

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

    # Common payload for translations
    files = {
        "file": (filename, file_bytes, clean_content_type),
    }

    # Attempt 1: Groq's dedicated /audio/translations endpoint (translates any language to English)
    translation_data = {
        "model": WHISPER_TRANSLATE_MODEL,
        "response_format": "verbose_json",
        "prompt": "Translate all spoken languages into clear, accurate English text only.",
    }

    async with httpx.AsyncClient(timeout=REQUEST_TIMEOUT) as client:
        try:
            response = await client.post(
                GROQ_TRANSLATION_URL,
                headers=headers,
                files=files,
                data=translation_data,
            )
            if response.status_code == 200:
                result = response.json()
                return {
                    "text": result.get("text", "").strip(),
                    "language": "en",  # Output is guaranteed English
                    "duration": result.get("duration"),
                }
        except Exception:
            pass  # Fall through to transcription with English translation prompt

        # Attempt 2: Fallback to /audio/transcriptions with whisper-large-v3-turbo and English translation prompt
        transcription_data = {
            "model": WHISPER_TURBO_MODEL,
            "response_format": "verbose_json",
            "prompt": "Translate and transcribe all speech into English only. Output must be in English language exclusively.",
        }

        # Re-build files dict as the previous stream was consumed
        files_fallback = {
            "file": (filename, file_bytes, clean_content_type),
        }

        response = await client.post(
            GROQ_TRANSCRIPTION_URL,
            headers=headers,
            files=files_fallback,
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
        "language": "en",
        "duration": result.get("duration"),
    }
