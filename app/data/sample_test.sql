CREATE TABLE projects (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    category TEXT NOT NULL,
    hours_logged INTEGER NOT NULL,
    status TEXT NOT NULL
);

INSERT INTO projects (name, category, hours_logged, status) VALUES
    ('Bac-a-SQL Sandbox', 'Backend / SQL', 18, 'In Progress'),
    ('Supplier Delay Tracker', 'Power BI / Data', 6, 'Completed'),
    ('Inventory Script', 'Python / ETL', 9, 'Completed'),
    ('Options Chain Puller', 'Finance / Data', 4, 'Planned'),
    ('Course Scheduler', 'OOP / Java', 22, 'Completed');