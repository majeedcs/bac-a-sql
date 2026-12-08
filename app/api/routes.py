import json
import sqlite3
from pathlib import Path
from fastapi import APIRouter, File, Form, HTTPException, UploadFile
from pydantic import BaseModel


from app.core.session_manager import session_manager
from app.core.sql_runner import execute_sql

router = APIRouter(prefix="/api", tags=["SQL Sandbox"])

MAX_SQL_FILE_BYTES = 512 * 1024  # 500 KB limit


class QueryRequest(BaseModel):
    query: str
    session_id: str | None = None
    dataset: str = "college"
    level_id: str | None = None


class ResetRequest(BaseModel):
    session_id: str | None = None
    dataset: str = "college"


def _load_levels() -> dict:
    levels_path = Path(__file__).resolve().parent.parent / "data" / "levels.json"
    with open(levels_path, "r", encoding="utf-8") as f:
        return json.load(f)


def _check_level(conn, dataset: str, level_id: str | None, user_result: dict) -> bool:
    if not level_id or not user_result.get("success"):
        return False

    levels_by_ds = _load_levels()
    level = next((l for l in levels_by_ds.get(dataset, []) if l["id"] == level_id), None)
    if not level:
        return False

    # Case 1: SELECT challenge — compare user's output rows against solution_sql
    if level.get("solution_sql"):
        expected = execute_sql(conn, level["solution_sql"])
        return (
            expected["success"]
            and user_result["rows"] == expected["rows"]
            and len(user_result["columns"]) == len(expected["columns"])
        )

    # Case 2: INSERT / UPDATE / DELETE challenge — run verify_sql to check DB state
    if level.get("verify_sql"):
        check = execute_sql(conn, level["verify_sql"])
        return check["success"] and len(check["rows"]) > 0

    return False


@router.post("/execute")
def run_query(payload: QueryRequest):
    session_id, conn, active_dataset = session_manager.get_or_create_session(
        payload.session_id, dataset=payload.dataset
    )
    result = execute_sql(conn, payload.query)
    level_passed = _check_level(conn, active_dataset, payload.level_id, result)
    schema = session_manager.get_schema(conn)

    return {
        "session_id": session_id,
        "dataset": active_dataset,
        "level_passed": level_passed,
        "schema": schema,
        **result,
    }


@router.post("/reset")
def reset_database(payload: ResetRequest):
    new_session_id, conn, active_dataset = session_manager.reset_session(
        payload.session_id, dataset=payload.dataset
    )
    return {
        "session_id": new_session_id,
        "dataset": active_dataset,
        "schema": session_manager.get_schema(conn),
        "message": "Database reset to initial state.",
    }


@router.get("/levels")
def get_levels():
    return _load_levels()

@router.post("/upload-sql")
async def upload_sql_file(
    file: UploadFile = File(...),
    session_id: str | None = Form(None),
):
    """
    Accepts a user-uploaded .sql file (max 500 KB), seeds a fresh isolated
    in-memory SQLite session, and returns the resulting live schema.
    """
    if not file.filename or not file.filename.lower().endswith(".sql"):
        raise HTTPException(status_code=400, detail="Only .sql files are supported.")

    raw_bytes = await file.read()
    if len(raw_bytes) > MAX_SQL_FILE_BYTES:
        raise HTTPException(
            status_code=413,
            detail="File too large. Maximum allowed size is 500 KB.",
        )

    try:
        sql_script = raw_bytes.decode("utf-8")
    except UnicodeDecodeError:
        raise HTTPException(status_code=400, detail="File must be valid UTF-8 text.")

    if not sql_script.strip():
        raise HTTPException(status_code=400, detail="Uploaded .sql file is empty.")

    try:
        new_session_id, conn, active_dataset = session_manager.create_custom_session(
            sql_script, session_id=session_id
        )
    except sqlite3.Error as e:
        raise HTTPException(status_code=400, detail=f"SQL Import Error: {str(e)}")

    return {
        "session_id": new_session_id,
        "dataset": active_dataset,
        "filename": file.filename,
        "schema": session_manager.get_schema(conn),
        "message": f"Loaded '{file.filename}' successfully.",
    }