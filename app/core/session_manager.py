import sqlite3
import uuid
from pathlib import Path
from typing import Any, Dict, List, Tuple

DATASET_FILES = {
    "college": "seed_college.sql",
    "pokemon": "seed_pokemon.sql",
}


class SessionManager:
    def __init__(self):
        self._sessions: Dict[str, Dict[str, Any]] = {}

    def _seed_database(self, conn: sqlite3.Connection, dataset: str) -> None:
        filename = DATASET_FILES.get(dataset, "seed_college.sql")
        seed_path = Path(__file__).resolve().parent.parent / "data" / filename
        with open(seed_path, "r", encoding="utf-8") as f:
            conn.executescript(f.read())
        conn.commit()

    def get_or_create_session(
        self, session_id: str | None = None, dataset: str = "college"
    ) -> Tuple[str, sqlite3.Connection, str]:
        chosen_dataset = dataset if dataset in DATASET_FILES else "college"

        if session_id and session_id in self._sessions:
            existing = self._sessions[session_id]
            if existing["dataset"] == chosen_dataset:
                return session_id, existing["conn"], existing["dataset"]
            existing["conn"].close()
            del self._sessions[session_id]

        new_session_id = str(uuid.uuid4())
        conn = sqlite3.connect(":memory:", check_same_thread=False)
        conn.row_factory = sqlite3.Row

        self._seed_database(conn, chosen_dataset)
        self._sessions[new_session_id] = {"conn": conn, "dataset": chosen_dataset}
        return new_session_id, conn, chosen_dataset

    def reset_session(
        self, session_id: str | None = None, dataset: str = "college"
    ) -> Tuple[str, sqlite3.Connection, str]:
        if session_id and session_id in self._sessions:
            dataset = self._sessions[session_id]["dataset"]
            self._sessions[session_id]["conn"].close()
            del self._sessions[session_id]

        return self.get_or_create_session(None, dataset=dataset)

    def get_schema(self, conn: sqlite3.Connection) -> List[Dict[str, Any]]:
        cursor = conn.cursor()
        cursor.execute(
            "SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' ORDER BY name;"
        )
        tables = [row["name"] for row in cursor.fetchall()]

        schema = []
        for table in tables:
            cursor.execute(f"PRAGMA table_info('{table}');")
            cols = [
                {
                    "name": col["name"],
                    "type": col["type"] or "ANY",
                    "pk": bool(col["pk"]),
                }
                for col in cursor.fetchall()
            ]
            schema.append({"table": table, "columns": cols})
        cursor.close()
        return schema


session_manager = SessionManager()