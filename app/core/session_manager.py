import re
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


    def _normalize_sql_script(self, sql_script: str) -> str:
        """
        Translates common MySQL/phpMyAdmin dump syntax into valid SQLite SQL.
        Splits statements safely outside string literals and normalizes dialect differences.
        """
        # 1. Remove MySQL conditional comments (/*!40101 ... */) and # line comments
        cleaned = re.sub(r"/\*![0-9]*.*?\*/;?", "", sql_script, flags=re.DOTALL)
        cleaned = re.sub(r"^\s*#.*$", "", cleaned, flags=re.MULTILINE)

        # 2. Convert MySQL backslash-escaped quotes (\') into SQL-standard ('')
        cleaned = cleaned.replace("\\'", "''")

        # 3. Split statements by semicolon ONLY when outside single-quoted strings
        statements = []
        current = []
        in_single_quote = False
        i = 0
        while i < len(cleaned):
            ch = cleaned[i]
            if ch == "'":
                # Check for doubled quote '' inside string
                if in_single_quote and i + 1 < len(cleaned) and cleaned[i + 1] == "'":
                    current.append("''")
                    i += 2
                    continue
                in_single_quote = not in_single_quote
                current.append(ch)
            elif ch == ";" and not in_single_quote:
                statements.append("".join(current))
                current = []
            else:
                current.append(ch)
            i += 1
        if current:
            statements.append("".join(current))

        # 4. Drop MySQL-only statements (SET, ALTER TABLE, LOCK TABLES, etc.)
        ignored_stmt_starts = (
            "SET ",
            "START TRANSACTION",
            "COMMIT",
            "LOCK TABLES",
            "UNLOCK TABLES",
            "USE ",
            "CREATE DATABASE",
            "DROP DATABASE",
            "ALTER TABLE",
        )
        kept_statements = []
        for stmt in statements:
            no_comments = re.sub(r"^\s*--.*$", "", stmt, flags=re.MULTILINE).strip()
            if not no_comments:
                continue
            if any(no_comments.upper().startswith(prefix) for prefix in ignored_stmt_starts):
                continue
            kept_statements.append(no_comments)

        cleaned = ";\n".join(kept_statements) + (";" if kept_statements else "")

        # 5. Convert ENUM(...) and SET(...) column definitions to TEXT
        cleaned = re.sub(r"\bENUM\s*\([^)]*\)", "TEXT", cleaned, flags=re.IGNORECASE)
        cleaned = re.sub(r"\bSET\s*\([^)]*\)", "TEXT", cleaned, flags=re.IGNORECASE)

        # 6. Translate MySQL column/table modifiers to SQLite equivalents
        cleaned = re.sub(
            r"\b(TINY|SMALL|MEDIUM|BIG)?INT(EGER)?(\(\d+\))?\b",
            "INTEGER",
            cleaned,
            flags=re.IGNORECASE,
        )
        cleaned = re.sub(r"\bUNSIGNED\b", "", cleaned, flags=re.IGNORECASE)
        cleaned = re.sub(r"\bCHARACTER\s+SET\s+\w+", "", cleaned, flags=re.IGNORECASE)
        cleaned = re.sub(r"\bCOLLATE\s+\w+", "", cleaned, flags=re.IGNORECASE)
        cleaned = re.sub(r"\bUSING\s+(BTREE|HASH)\b", "", cleaned, flags=re.IGNORECASE)
        cleaned = re.sub(r"\bON\s+UPDATE\s+CURRENT_TIMESTAMP\b", "", cleaned, flags=re.IGNORECASE)
        cleaned = re.sub(r"\bCOMMENT\s+'[^']*'", "", cleaned, flags=re.IGNORECASE)
        cleaned = re.sub(
            r"\bINTEGER(\s+NOT\s+NULL)?(\s+PRIMARY\s+KEY)?\s+AUTO_INCREMENT\b",
            "INTEGER PRIMARY KEY AUTOINCREMENT",
            cleaned,
            flags=re.IGNORECASE,
        )
        cleaned = re.sub(r"\bAUTO_INCREMENT\b", "", cleaned, flags=re.IGNORECASE)
        cleaned = re.sub(r"\)\s*ENGINE\s*=.*?;", ");", cleaned, flags=re.IGNORECASE | re.DOTALL)

        # 7. Filter out standalone inline KEY/INDEX lines inside CREATE TABLE
        lines = []
        for line in cleaned.splitlines():
            upper = line.strip().upper()
            if re.match(r"^(UNIQUE\s+|FULLTEXT\s+|SPATIAL\s+)?(KEY|INDEX)\s+`?\w+`?\s*\(", upper):
                continue
            lines.append(line)

        result = "\n".join(lines)
        result = re.sub(r",\s*\)", "\n)", result)
        return result

    def create_custom_session(self, sql_script: str, session_id: str | None = None) -> Tuple[str, sqlite3.Connection, str]:
        """
        Creates a fresh in-memory SQLite session seeded with a user-uploaded .sql script.
        Normalizes common MySQL dump syntax so standard exports load cleanly.
        """
        if session_id and session_id in self._sessions:
            self._sessions[session_id]["conn"].close()
            del self._sessions[session_id]

        normalized_sql = self._normalize_sql_script(sql_script)

        conn = sqlite3.connect(":memory:", check_same_thread=False)
        conn.row_factory = sqlite3.Row

        try:
            conn.executescript(normalized_sql)
            conn.commit()
        except sqlite3.Error:
            conn.close()
            raise

        new_session_id = str(uuid.uuid4())
        self._sessions[new_session_id] = {"conn": conn, "dataset": "custom"}
        return new_session_id, conn, "custom"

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