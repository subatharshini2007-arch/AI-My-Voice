from datetime import datetime, timezone
from pathlib import Path
import sqlite3

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

BASE_DIR = Path(__file__).resolve().parent
DATA_DIR = BASE_DIR / "data"
DATA_DIR.mkdir(exist_ok=True)
DB_PATH = DATA_DIR / "meeting_twin.db"

app = FastAPI(
    title="AI Meeting Twin API",
    version="1.0.0",
    description="Local prototype API. Speech is browser-generated; no meeting integration is enabled.",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://127.0.0.1:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


def get_connection():
    connection = sqlite3.connect(DB_PATH)
    connection.row_factory = sqlite3.Row
    return connection


def initialize_database():
    with get_connection() as conn:
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS messages (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                text TEXT NOT NULL,
                approved INTEGER NOT NULL DEFAULT 0,
                created_at TEXT NOT NULL
            )
            """
        )
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS voice_settings (
                id INTEGER PRIMARY KEY CHECK (id = 1),
                voice_name TEXT NOT NULL DEFAULT 'default',
                rate REAL NOT NULL DEFAULT 1.0,
                pitch REAL NOT NULL DEFAULT 1.0
            )
            """
        )
        conn.execute(
            "INSERT OR IGNORE INTO voice_settings (id, voice_name, rate, pitch) VALUES (1, 'default', 1.0, 1.0)"
        )


initialize_database()


class MessageCreate(BaseModel):
    text: str = Field(min_length=1, max_length=1200)
    approved: bool = False


class VoiceSettingsUpdate(BaseModel):
    voice_name: str = Field(default="default", min_length=1, max_length=200)
    rate: float = Field(default=1.0, ge=0.7, le=1.3)
    pitch: float = Field(default=1.0, ge=0.7, le=1.3)


@app.get("/api/health")
def health():
    return {
        "status": "ok",
        "service": "AI Meeting Twin API",
        "mode": "local-prototype",
        "speech": "browser-speech-synthesis",
        "meeting_connected": False,
    }


@app.get("/api/messages")
def list_messages():
    with get_connection() as conn:
        rows = conn.execute(
            "SELECT id, text, approved, created_at FROM messages ORDER BY id DESC LIMIT 50"
        ).fetchall()
    return [
        {
            "id": row["id"],
            "text": row["text"],
            "approved": bool(row["approved"]),
            "created_at": row["created_at"],
        }
        for row in rows
    ]


@app.post("/api/messages")
def create_message(payload: MessageCreate):
    text = payload.text.strip()
    if not text:
        raise HTTPException(status_code=422, detail="Message cannot be blank.")
    created_at = datetime.now(timezone.utc).isoformat()
    with get_connection() as conn:
        cursor = conn.execute(
            "INSERT INTO messages (text, approved, created_at) VALUES (?, ?, ?)",
            (text, int(payload.approved), created_at),
        )
        message_id = cursor.lastrowid
    return {
        "id": message_id,
        "text": text,
        "approved": payload.approved,
        "created_at": created_at,
    }


@app.delete("/api/messages")
def delete_messages():
    with get_connection() as conn:
        conn.execute("DELETE FROM messages")
    return {"status": "ok", "message": "Message history cleared."}


@app.get("/api/settings/voice")
def get_voice_settings():
    with get_connection() as conn:
        row = conn.execute(
            "SELECT voice_name, rate, pitch FROM voice_settings WHERE id = 1"
        ).fetchone()
    if row is None:
        return {"voice_name": "default", "rate": 1.0, "pitch": 1.0}
    return {"voice_name": row["voice_name"], "rate": row["rate"], "pitch": row["pitch"]}


@app.put("/api/settings/voice")
def update_voice_settings(payload: VoiceSettingsUpdate):
    with get_connection() as conn:
        conn.execute(
            """
            INSERT INTO voice_settings (id, voice_name, rate, pitch)
            VALUES (1, ?, ?, ?)
            ON CONFLICT(id) DO UPDATE SET
                voice_name = excluded.voice_name,
                rate = excluded.rate,
                pitch = excluded.pitch
            """,
            (payload.voice_name, payload.rate, payload.pitch),
        )
    return {
        "voice_name": payload.voice_name,
        "rate": payload.rate,
        "pitch": payload.pitch,
        "status": "saved",
    }
