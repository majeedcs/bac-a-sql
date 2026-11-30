CREATE TABLE students (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    program TEXT NOT NULL,
    grade INTEGER NOT NULL
);

CREATE TABLE enrollments (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    student_id INTEGER NOT NULL,
    course_code TEXT NOT NULL,
    semester TEXT NOT NULL,
    FOREIGN KEY (student_id) REFERENCES students(id)
);

INSERT INTO students (name, program, grade) VALUES
    ('Alice Martin', 'Computer Science', 92),
    ('Bob Tremblay', 'Computer Science', 78),
    ('Charlie Roy', 'Data Analytics', 85),
    ('Diana Gagnon', 'Data Analytics', 95);

INSERT INTO enrollments (student_id, course_code, semester) VALUES
    (1, '420-DB1', 'Fall 2026'),
    (1, '420-PY2', 'Fall 2026'),
    (2, '420-DB1', 'Fall 2026'),
    (3, '420-DA1', 'Fall 2026'),
    (4, '420-DA1', 'Fall 2026');