"""
Database engine, session factory, and declarative base.

Provides synchronous SQLAlchemy connectivity to MySQL via the pymysql driver,
with an automatic SQLite fallback for serverless/local environments.
"""

import logging
from typing import Generator
from urllib.parse import urlparse
import pymysql

# Register PyMySQL as MySQLdb so standard mysql:// connection strings work without mysqlclient
pymysql.install_as_MySQLdb()

from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker, declarative_base, Session

from app.config import settings

import ssl

logger = logging.getLogger(__name__)


def _get_normalized_db_url(raw_url: str) -> str:
    """Ensure MySQL URLs use the pymysql driver prefix."""
    if raw_url.startswith("mysql://"):
        return raw_url.replace("mysql://", "mysql+pymysql://", 1)
    return raw_url


db_url = _get_normalized_db_url(settings.DATABASE_URL)

# Configure TLS/SSL context for cloud MySQL providers (e.g., TiDB Cloud Serverless)
ssl_context = None
if "tidbcloud" in db_url.lower() or "ssl" in db_url.lower():
    try:
        ssl_context = ssl.create_default_context()
    except Exception as exc:
        logger.warning(f"Failed to create default SSL context: {exc}")

# Create the SQLAlchemy engine safely with automatic SQLite fallback
try:
    connect_args = {}
    if ssl_context and "mysql" in db_url:
        connect_args["ssl"] = ssl_context

    if "sqlite" in db_url:
        engine = create_engine(db_url, connect_args={"check_same_thread": False})
    else:
        engine = create_engine(
            db_url,
            connect_args=connect_args,
            pool_pre_ping=True,
            pool_size=10,
            max_overflow=20,
        )
except Exception as e:
    logger.warning(f"Failed to create primary engine ({e}). Falling back to SQLite.")
    db_url = "sqlite:///./speech_to_text.db"
    engine = create_engine(db_url, connect_args={"check_same_thread": False})

# Session factory bound to the engine
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

# Declarative base class for ORM models
Base = declarative_base()


def init_db() -> None:
    """
    Ensure the target database exists (for MySQL) and create all tables.
    Falls back to SQLite for local development or if MySQL is unreachable.
    """
    global engine, SessionLocal, db_url

    try:
        url = urlparse(db_url)
        if "mysql" in db_url and url.path:
            db_name = url.path.lstrip("/").split("?")[0]
            if db_name:
                conn_kwargs = {
                    "host": url.hostname or "localhost",
                    "port": url.port or 3306,
                    "user": url.username or "root",
                    "password": url.password or "",
                    "charset": "utf8mb4",
                    "connect_timeout": 4,
                }
                if ssl_context:
                    conn_kwargs["ssl"] = ssl_context
                conn = pymysql.connect(**conn_kwargs)
                with conn.cursor() as cursor:
                    cursor.execute(
                        f"CREATE DATABASE IF NOT EXISTS `{db_name}` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;"
                    )
                conn.commit()
                conn.close()
                logger.info(f"Database '{db_name}' verified/created.")

        Base.metadata.create_all(bind=engine)
        logger.info("Database tables initialized successfully via primary engine.")
    except Exception as exc:
        if "mysql" in db_url:
            logger.warning(
                f"MySQL is unreachable ({exc}). Falling back to SQLite for local/cloud deployment."
            )
            sqlite_url = "sqlite:///./speech_to_text.db"
            engine = create_engine(sqlite_url, connect_args={"check_same_thread": False})
            SessionLocal.configure(bind=engine)
            Base.metadata.create_all(bind=engine)
            logger.info("Initialized local SQLite database fallback (speech_to_text.db).")
        else:
            raise exc


def get_db() -> Generator[Session, None, None]:
    """
    FastAPI dependency that provides a database session.

    Yields a SQLAlchemy session and ensures it is closed after the
    request completes, even if an exception occurs.
    """
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
