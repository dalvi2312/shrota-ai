"""
Transcription API router.

Provides CRUD operations for transcription records and an audio
upload endpoint that delegates to the Groq Whisper service.
"""

from datetime import datetime, timezone
from typing import List, Optional

from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.transcription import Transcription
from app.schemas.transcription import (
    TranscriptionCreate,
    TranscriptionResponse,
    TranscriptionUpdate,
    TranscribeResponse,
)
from app.services.groq_service import transcribe_audio

router = APIRouter(
    prefix="/api/transcriptions",
    tags=["transcriptions"],
)

# Audio MIME types accepted by the transcribe endpoint
ALLOWED_EXTENSIONS = {"wav", "mp3", "webm", "ogg", "m4a", "flac"}


def _get_extension(filename: str) -> str:
    """Extract the lowercase file extension from a filename."""
    return filename.rsplit(".", 1)[-1].lower() if "." in filename else ""


# --------------------------------------------------------------------------- #
#  POST /transcribe – Upload audio, transcribe via Groq, persist result
# --------------------------------------------------------------------------- #

@router.post(
    "/transcribe",
    response_model=TranscriptionResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Transcribe an audio file",
)
async def transcribe(
    file: UploadFile = File(..., description="Audio file to transcribe"),
    user_id: str = Form(..., description="User identifier"),
    prev_text: Optional[str] = Form(None, description="Previous chunk transcription for rolling continuity"),
    db: Session = Depends(get_db),
) -> TranscriptionResponse:
    """
    Accept an audio upload, send it to Groq Whisper for transcription,
    store the result in the database, and return the complete transcription record.
    """
    # Validate file extension
    ext = _get_extension(file.filename or "")
    if ext not in ALLOWED_EXTENSIONS:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=(
                f"Unsupported audio format '.{ext}'. "
                f"Allowed formats: {', '.join(sorted(ALLOWED_EXTENSIONS))}."
            ),
        )

    # Read file content
    file_bytes = await file.read()
    if not file_bytes:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Uploaded file is empty.",
        )

    # Check if a previous transcript exists for rolling context continuity
    if not prev_text:
        latest = (
            db.query(Transcription)
            .filter(Transcription.user_id == user_id)
            .order_by(Transcription.created_at.desc())
            .first()
        )
        if latest and latest.text:
            prev_text = latest.text

    # Call the Groq Whisper service
    try:
        result = await transcribe_audio(
            file_bytes=file_bytes,
            filename=file.filename or f"audio.{ext}",
            content_type=file.content_type or "application/octet-stream",
            prev_text=prev_text,
        )
    except RuntimeError as exc:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail=str(exc),
        )

    # Deduplication guard: Return existing record if identical text was created within 4 seconds
    recent = (
        db.query(Transcription)
        .filter(Transcription.user_id == user_id)
        .order_by(Transcription.created_at.desc())
        .first()
    )
    if recent and recent.text == result["text"] and recent.created_at:
        now_utc = datetime.now(timezone.utc)
        rec_time = recent.created_at if recent.created_at.tzinfo else recent.created_at.replace(tzinfo=timezone.utc)
        if (now_utc - rec_time).total_seconds() < 4:
            return recent

    # Persist the transcription
    transcription = Transcription(
        user_id=user_id,
        text=result["text"],
        language=result.get("language"),
        duration=result.get("duration"),
    )
    db.add(transcription)
    db.commit()
    db.refresh(transcription)

    return transcription


# --------------------------------------------------------------------------- #
#  POST / – Create a transcription record directly (manual CRUD)
# --------------------------------------------------------------------------- #

@router.post(
    "/",
    response_model=TranscriptionResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Create a transcription record directly",
)
def create_transcription(
    payload: TranscriptionCreate,
    db: Session = Depends(get_db),
) -> TranscriptionResponse:
    """Create a new transcription entry directly."""
    transcription = Transcription(
        user_id=payload.user_id,
        text=payload.text,
        language=payload.language or "auto",
        duration=payload.duration,
    )
    db.add(transcription)
    db.commit()
    db.refresh(transcription)
    return transcription


# --------------------------------------------------------------------------- #
#  GET / – List transcriptions for a user (chronological for chat display)
# --------------------------------------------------------------------------- #

@router.get(
    "/",
    response_model=List[TranscriptionResponse],
    summary="List user transcriptions",
)
def list_transcriptions(
    user_id: str,
    db: Session = Depends(get_db),
) -> List[TranscriptionResponse]:
    """Return all transcriptions belonging to the given user in chronological order."""
    transcriptions = (
        db.query(Transcription)
        .filter(Transcription.user_id == user_id)
        .order_by(Transcription.created_at.asc())
        .all()
    )
    return transcriptions


# --------------------------------------------------------------------------- #
#  GET /{transcription_id} – Get a single transcription
# --------------------------------------------------------------------------- #

@router.get(
    "/{transcription_id}",
    response_model=TranscriptionResponse,
    summary="Get a transcription by ID",
)
def get_transcription(
    transcription_id: str,
    db: Session = Depends(get_db),
) -> TranscriptionResponse:
    """Retrieve a single transcription record by its ID."""
    transcription = db.query(Transcription).filter(
        Transcription.id == transcription_id
    ).first()

    if not transcription:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Transcription with id '{transcription_id}' not found.",
        )

    return transcription


# --------------------------------------------------------------------------- #
#  PUT /{transcription_id} – Update transcription text
# --------------------------------------------------------------------------- #

@router.put(
    "/{transcription_id}",
    response_model=TranscriptionResponse,
    summary="Update transcription text",
)
def update_transcription(
    transcription_id: str,
    payload: TranscriptionUpdate,
    db: Session = Depends(get_db),
) -> TranscriptionResponse:
    """Update the text of an existing transcription."""
    transcription = db.query(Transcription).filter(
        Transcription.id == transcription_id
    ).first()

    if not transcription:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Transcription with id '{transcription_id}' not found.",
        )

    transcription.text = payload.text
    db.commit()
    db.refresh(transcription)

    return transcription


# --------------------------------------------------------------------------- #
#  DELETE /{transcription_id} – Remove a transcription
# --------------------------------------------------------------------------- #

@router.delete(
    "/{transcription_id}",
    summary="Delete a transcription",
)
def delete_transcription(
    transcription_id: str,
    db: Session = Depends(get_db),
) -> dict:
    """Delete a transcription record by its ID."""
    transcription = db.query(Transcription).filter(
        Transcription.id == transcription_id
    ).first()

    if not transcription:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Transcription with id '{transcription_id}' not found.",
        )

    db.delete(transcription)
    db.commit()

    return {"message": "Transcription deleted successfully"}
