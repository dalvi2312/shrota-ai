"""
SQLAlchemy ORM model for the transcriptions table.
"""

import uuid

from sqlalchemy import Column, String, Text, Float, DateTime, func
from app.database import Base


class Transcription(Base):
    """Represents a single speech-to-text transcription record."""

    __tablename__ = "transcriptions"

    id: str = Column(
        String(36),
        primary_key=True,
        default=lambda: str(uuid.uuid4()),
        comment="Unique transcription identifier (UUID4)",
    )
    user_id: str = Column(
        String(36),
        nullable=False,
        index=True,
        comment="Owner user identifier",
    )
    text: str = Column(
        Text,
        nullable=False,
        comment="Transcribed text content",
    )
    language: str = Column(
        String(50),
        nullable=True,
        default="auto",
        comment="Detected or specified language code",
    )
    duration: float = Column(
        Float,
        nullable=True,
        comment="Audio duration in seconds",
    )
    created_at = Column(
        DateTime(timezone=True),
        server_default=func.now(),
        comment="Record creation timestamp",
    )
    updated_at = Column(
        DateTime(timezone=True),
        server_default=func.now(),
        onupdate=func.now(),
        comment="Record last-update timestamp",
    )

    def __repr__(self) -> str:
        return f"<Transcription id={self.id!r} user_id={self.user_id!r}>"
