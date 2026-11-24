import sqlite3
import uuid
from typing import Dict, Tuple
from pathlib import Path


class SessionManager:
    def __init__(self):
        # Maps a user's session_id (UUID string) to their private RAM database connection
        self._sessions: Dict[str, sqlite3.Connection] = {}

    def _seed_database(self, conn: sqlite3.Connection) -> None:
        """Populates a fresh in-memory database from app/data/seed_data.sql."""
        seed_path = Path(__file__).resolve().parent.parent / "data" / "seed_data.sql"
        with open(seed_path, "r", encoding="utf-8") as f:
            conn.executescript(f.read())
        conn.commit()

    def get_or_create_session(self, session_id: str | None = None) -> Tuple[str, sqlite3.Connection]:
        """
        Returns the existing SQLite connection for session_id,
        or creates and seeds a brand-new isolated database in RAM.
        """
        if session_id and session_id in self._sessions:
            return session_id, self._sessions[session_id]

        new_session_id = str(uuid.uuid4())
        conn = sqlite3.connect(":memory:", check_same_thread=False)
        conn.row_factory = sqlite3.Row

        self._seed_database(conn)
        self._sessions[new_session_id] = conn
        return new_session_id, conn

    def reset_session(self, session_id: str) -> Tuple[str, sqlite3.Connection]:
        """Destroys the user's current database and replaces it with a fresh seeded one."""
        if session_id in self._sessions:
            self._sessions[session_id].close()
            del self._sessions[session_id]

        return self.get_or_create_session(None)


# Single shared instance used across the FastAPI app
session_manager = SessionManager()