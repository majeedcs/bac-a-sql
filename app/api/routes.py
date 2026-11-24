import json
from pathlib import Path

from fastapi import APIRouter
from pydantic import BaseModel

from app.core.session_manager import session_manager
from app.core.sql_runner import execute_sql

router = APIRouter(prefix="/api", tags=["SQL Sandbox"])


class QueryRequest(BaseModel):
    query: str
    session_id: str | None = None


class ResetRequest(BaseModel):
    session_id: str | None = None


@router.post("/execute")
def run_query(payload: QueryRequest):
    """
    Executes a SQL query within the user's isolated session.
    Creates a new session automatically if session_id is missing or expired.
    """
    session_id, conn = session_manager.get_or_create_session(payload.session_id)
    result = execute_sql(conn, payload.query)

    return {
        "session_id": session_id,
        **result,
    }


@router.post("/reset")
def reset_database(payload: ResetRequest):
    """
    Resets the user's database back to its initial seeded state.
    """
    new_session_id, _ = session_manager.reset_session(payload.session_id or "")
    return {
        "session_id": new_session_id,
        "message": "Database reset to initial state.",
    }

@router.get("/levels")
def get_levels():
    """Returns the bilingual guided practice levels."""
    levels_path = Path(__file__).resolve().parent.parent / "data" / "levels.json"
    with open(levels_path, "r", encoding="utf-8") as f:
        return json.load(f)