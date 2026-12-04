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