"""
Pydantic schemas for transcription request / response validation.
"""

from datetime import datetime
from typing import Optional

from pydantic import BaseModel, Field


class TranscriptionCreate(BaseModel):
    """Schema for creating a transcription record directly (without audio upload)."""

    user_id: str = Field(..., description="Owner user identifier")
    text: str = Field(..., description="Transcribed text content")
    language: Optional[str] = Field(None, description="Language code")
    duration: Optional[float] = Field(None, description="Audio duration in seconds")


class TranscriptionUpdate(BaseModel):
    """Schema for updating an existing transcription's text."""

    text: str = Field(..., description="Updated transcription text")


class TranscriptionResponse(BaseModel):
    """Full transcription record returned to the client."""

    id: str
    user_id: str
    text: str
    language: Optional[str] = None
    duration: Optional[float] = None
    created_at: Optional[datetime] = None
    updated_at: Optional[datetime] = None

    class Config:
        from_attributes = True


class TranscribeResponse(BaseModel):
    """Lightweight response returned immediately after a transcribe request."""

    id: str
    text: str
    language: Optional[str] = None
    duration: Optional[float] = None
