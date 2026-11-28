"""
VoiceScribe API – FastAPI application entry point.

Configures CORS, registers routers, and creates database tables on startup.
"""

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.config import settings
from app.database import init_db
from app.routers.transcriptions import router as transcriptions_router

app = FastAPI(
    title="Shrota AI API",
    description="Production-ready Multilingual Speech-to-Text REST API powered by Groq Whisper.",
    version="1.0.0",
)

# ---------------------------------------------------------------------------
# CORS middleware – allow the configured frontend origins
# ---------------------------------------------------------------------------
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origin_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ---------------------------------------------------------------------------
# Router registration
# ---------------------------------------------------------------------------
app.include_router(transcriptions_router)


# ---------------------------------------------------------------------------
# Startup event – ensure database tables exist
# ---------------------------------------------------------------------------
@app.on_event("startup")
def on_startup() -> None:
    """Create all database tables if they do not already exist."""
    init_db()


# ---------------------------------------------------------------------------
# Root & health-check endpoints
# ---------------------------------------------------------------------------
@app.get("/", tags=["root"], summary="API information")
def root() -> dict:
    """Return basic API metadata."""
    return {
        "name": "Shrota AI API",
        "version": "1.0.0",
        "description": "Multilingual Speech-to-Text REST API powered by Groq Whisper",
        "docs": "/docs",
    }


@app.get("/api/health", tags=["health"], summary="Health check")
def health_check() -> dict:
    """Lightweight health probe for load balancers and orchestrators."""
    return {"status": "healthy"}
