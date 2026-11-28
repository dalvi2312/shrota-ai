"""
Application configuration loaded from environment variables.

Uses pydantic-settings to validate and parse .env file values
into strongly-typed Python objects.
"""

from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    """Application settings sourced from environment variables / .env file."""

    # Groq API key for Whisper speech-to-text
    GROQ_API_KEY: str = ""

    # MySQL connection string (pymysql driver)
    DATABASE_URL: str = (
        "mysql+pymysql://root:password@localhost:3306/speech_to_text"
    )

    # Comma-separated list of allowed CORS origins
    CORS_ORIGINS: str = "http://localhost:5173,http://localhost:3000"

    @property
    def cors_origin_list(self) -> list[str]:
        """Split the comma-separated CORS_ORIGINS string into a list."""
        return [origin.strip() for origin in self.CORS_ORIGINS.split(",") if origin.strip()]

    class Config:
        env_file = ("../.env", ".env")
        env_file_encoding = "utf-8"
        extra = "ignore"


# Singleton settings instance used throughout the application
settings = Settings()
