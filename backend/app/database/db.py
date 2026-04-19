"""
SQLite database setup and session management.
Stores prediction history and training round logs.
"""

import os
from pathlib import Path

from sqlalchemy import create_engine, Column, Integer, Float, String, DateTime, Text
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import sessionmaker
from sqlalchemy.sql import func

# Database path
BASE_DIR = Path(__file__).resolve().parent.parent.parent.parent
DB_PATH = os.environ.get("DB_PATH", str(BASE_DIR / "backend" / "mental_health.db"))

SQLALCHEMY_DATABASE_URL = f"sqlite:///{DB_PATH}"

engine = create_engine(
    SQLALCHEMY_DATABASE_URL,
    connect_args={"check_same_thread": False},
    echo=False,
)

SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()


# --- Models ---

class PredictionHistory(Base):
    """Log of every prediction made by a user."""
    __tablename__ = "prediction_history"

    id = Column(Integer, primary_key=True, autoincrement=True)
    screen_time_hours = Column(Float, nullable=False)
    daily_unlocks = Column(Float, nullable=False)
    app_usage_social = Column(Float, nullable=False)
    sleep_hours = Column(Float, nullable=False)
    night_phone_usage = Column(Float, nullable=False)
    call_frequency = Column(Float, nullable=False)
    message_frequency = Column(Float, nullable=False)
    risk_level = Column(String(20), nullable=False)
    confidence = Column(Float, nullable=False)
    mental_health_score = Column(Integer, nullable=False)
    explanation = Column(Text, nullable=True)  # JSON string
    created_at = Column(DateTime(timezone=True), server_default=func.now())


class TrainingRound(Base):
    """Log of each federated training round."""
    __tablename__ = "training_rounds"

    id = Column(Integer, primary_key=True, autoincrement=True)
    round_number = Column(Integer, nullable=False)
    num_clients = Column(Integer, nullable=False)
    accuracy = Column(Float, nullable=True)
    loss = Column(Float, nullable=True)
    dp_noise_std = Column(Float, default=0.0)
    created_at = Column(DateTime(timezone=True), server_default=func.now())


class ModelVersion(Base):
    """Track model versions produced by federated training."""
    __tablename__ = "model_versions"

    id = Column(Integer, primary_key=True, autoincrement=True)
    version = Column(Integer, nullable=False)
    model_type = Column(String(100), default="LogisticRegression")
    accuracy = Column(Float, nullable=True)
    file_path = Column(String(500), nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())


def init_db():
    """Create all tables if they do not exist."""
    Base.metadata.create_all(bind=engine)


def get_db():
    """Synchronous session factory."""
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
