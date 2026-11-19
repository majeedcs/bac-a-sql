import sqlite3
from typing import Any, Dict


def execute_sql(conn: sqlite3.Connection, query: str) -> Dict[str, Any]:
    """
    Executes a single SQL query against a user's isolated SQLite connection.
    Returns a structured dictionary with columns, rows, or error details.
    """
    cleaned_query = query.strip()
    if not cleaned_query:
        return {
            "success": False,
            "error": "Query cannot be empty.",
            "columns": [],
            "rows": [],
            "rows_affected": 0,
        }

    cursor = conn.cursor()
    try:
        cursor.execute(cleaned_query)

        # If cursor.description is populated, the query returned rows (e.g., SELECT)
        if cursor.description is not None:
            columns = [col[0] for col in cursor.description]
            raw_rows = cursor.fetchall()
            # Convert sqlite3.Row objects into standard lists of values for JSON serialization
            rows = [list(row) for row in raw_rows]

            return {
                "success": True,
                "error": None,
                "columns": columns,
                "rows": rows,
                "rows_affected": len(rows),
            }

        # Otherwise, it was a write/DDL command (INSERT, UPDATE, DELETE, CREATE, DROP)
        conn.commit()
        return {
            "success": True,
            "error": None,
            "columns": [],
            "rows": [],
            "rows_affected": cursor.rowcount if cursor.rowcount != -1 else 0,
        }

    except sqlite3.Error as e:
        # Roll back any partial transaction state on error
        conn.rollback()
        return {
            "success": False,
            "error": str(e),
            "columns": [],
            "rows": [],
            "rows_affected": 0,
        }
    finally:
        cursor.close()