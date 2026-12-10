# Bac-à-SQL

Bilingual (English / French) interactive SQL sandbox and guided learning studio built with **FastAPI**, **SQLite (`:memory:`)**, and **HTML / CSS / Vanilla JavaScript**.

- **Live Demo:** https://bac-a-sql.onrender.com
- **Developer:** Majeed Kakar — [GitHub](https://github.com/majeedcs) | [LinkedIn](https://www.linkedin.com/in/majeed-kakar/)

## Key Features

- **Isolated In-Memory Sessions:** Uses per-session `sqlite3.connect(":memory:")` instances so `SELECT`, `INSERT`, `UPDATE`, and `DELETE` queries run safely without mutating shared data.
- **Multi-Dataset & Custom `.sql` Import:** Includes built-in **Academic DB** and **Pokémon DB** datasets plus a custom `.sql` uploader (up to **500 KB**) with MySQL/phpMyAdmin syntax normalization (`ENUM`, `SET`, `AUTO_INCREMENT`, `ENGINE`, `ALTER TABLE`, and conditional comments).
- **Guided Challenges & Free Sandbox:** Collapsible **Practice Path** sidebar with difficulty pills, progress tracking, hints, automatic answer grading, and a **Free Sandbox** mode.
- **Live Schema Explorer & Bilingual UI:** Clickable table pills (`PRAGMA table_info` / `sqlite_master` introspection), SQL keyword chips, `Ctrl+Enter` execution, and instant `EN` / `FR` switching.

## Architecture & Tech Stack

- **Backend:** FastAPI, Uvicorn, Pydantic, `python-multipart`, Python `sqlite3`
- **Frontend:** HTML5, CSS3 (dark slate & blue palette), Vanilla JavaScript
- **Deployment:** Render (`uvicorn app.main:app --host 0.0.0.0 --port $PORT`)

## Project Structure

```text
bac-a-sql/
├── app/
│   ├── api/routes.py           # Query execution, reset, levels, and .sql upload endpoints
│   ├── core/session_manager.py # In-memory SQLite sessions, schema lookup & SQL normalizer
│   ├── core/sql_runner.py      # Safe SQL execution & result formatting
│   ├── data/                   # Seed SQL scripts and bilingual challenge levels
│   ├── static/                 # HTML, CSS, and JavaScript frontend
│   └── main.py                 # FastAPI app entry point & static mount
└── requirements.txt
```

## Run Locally

```bash
git clone https://github.com/majeedcs/bac-a-sql.git
cd bac-a-sql
python -m venv .venv
.venv\Scripts\Activate.ps1
pip install -r requirements.txt
uvicorn app.main:app --reload
```

Open `[http://127.0.0.1:8000](http://127.0.0.1:8000)` in your browser.

## License

Open Source (License to be added).