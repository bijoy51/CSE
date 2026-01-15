const Database = require('better-sqlite3');
const path = require('path');
const bcrypt = require('bcryptjs');

// Create database directory if it doesn't exist
const fs = require('fs');
const dbDir = path.join(__dirname, '../../database');
if (!fs.existsSync(dbDir)) {
    fs.mkdirSync(dbDir, { recursive: true });
}

// Initialize database
const db = new Database(path.join(dbDir, 'cse_department.db'));

// Enable foreign keys
db.pragma('foreign_keys = ON');

// Create tables
const initDatabase = () => {
    // Sessions table
    db.exec(`
        CREATE TABLE IF NOT EXISTS sessions (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name VARCHAR(10) NOT NULL,
            full_name VARCHAR(20) NOT NULL,
            is_active BOOLEAN DEFAULT 1,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )
    `);

    // Teachers table
    db.exec(`
        CREATE TABLE IF NOT EXISTS teachers (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name VARCHAR(100) NOT NULL,
            user_id VARCHAR(50) UNIQUE NOT NULL,
            password_hash VARCHAR(255) NOT NULL,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )
    `);

    // Courses table
    db.exec(`
        CREATE TABLE IF NOT EXISTS courses (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            session_id INTEGER NOT NULL,
            course_code VARCHAR(20) NOT NULL,
            course_title VARCHAR(100) NOT NULL,
            year INTEGER NOT NULL,
            teacher_id INTEGER,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (session_id) REFERENCES sessions(id) ON DELETE CASCADE,
            FOREIGN KEY (teacher_id) REFERENCES teachers(id) ON DELETE SET NULL
        )
    `);

    // Students table (with auth fields for signup)
    db.exec(`
        CREATE TABLE IF NOT EXISTS students (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            roll_number VARCHAR(20) NOT NULL,
            name VARCHAR(100) NOT NULL,
            email VARCHAR(100) UNIQUE,
            password_hash VARCHAR(255),
            session_id INTEGER NOT NULL,
            year INTEGER NOT NULL,
            photo_path VARCHAR(255),
            face_descriptor TEXT,
            is_registered BOOLEAN DEFAULT 0,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (session_id) REFERENCES sessions(id) ON DELETE CASCADE
        )
    `);

    // Attendance table
    db.exec(`
        CREATE TABLE IF NOT EXISTS attendance (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            student_id INTEGER NOT NULL,
            course_id INTEGER NOT NULL,
            date DATE NOT NULL,
            status VARCHAR(10) NOT NULL,
            marked_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            marked_by INTEGER,
            match_confidence REAL,
            manual_override BOOLEAN DEFAULT 0,
            FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE,
            FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE CASCADE,
            FOREIGN KEY (marked_by) REFERENCES teachers(id) ON DELETE SET NULL,
            UNIQUE(student_id, course_id, date)
        )
    `);

    // Tutorials table
    db.exec(`
        CREATE TABLE IF NOT EXISTS tutorials (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            student_id INTEGER NOT NULL,
            course_id INTEGER NOT NULL,
            tutorial_number INTEGER NOT NULL,
            marks REAL,
            max_marks REAL DEFAULT 10,
            updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            updated_by INTEGER,
            FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE,
            FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE CASCADE,
            UNIQUE(student_id, course_id, tutorial_number)
        )
    `);

    // Admin config table
    db.exec(`
        CREATE TABLE IF NOT EXISTS admin_config (
            id INTEGER PRIMARY KEY,
            password_hash VARCHAR(255) NOT NULL
        )
    `);

    // Create indexes for better performance
    db.exec(`
        CREATE INDEX IF NOT EXISTS idx_students_session ON students(session_id);
        CREATE INDEX IF NOT EXISTS idx_courses_session ON courses(session_id);
        CREATE INDEX IF NOT EXISTS idx_attendance_date ON attendance(date);
        CREATE INDEX IF NOT EXISTS idx_attendance_student ON attendance(student_id);
        CREATE INDEX IF NOT EXISTS idx_attendance_course ON attendance(course_id);
        CREATE INDEX IF NOT EXISTS idx_tutorials_student ON tutorials(student_id);
        CREATE INDEX IF NOT EXISTS idx_tutorials_course ON tutorials(course_id);
    `);

    // Migration: Add new columns to students table if they don't exist
    const tableInfo = db.prepare("PRAGMA table_info(students)").all();
    const columnNames = tableInfo.map(col => col.name);

    if (!columnNames.includes('email')) {
        db.exec('ALTER TABLE students ADD COLUMN email VARCHAR(100)');
        db.exec('CREATE UNIQUE INDEX IF NOT EXISTS idx_students_email ON students(email) WHERE email IS NOT NULL');
        console.log('Added email column to students table');
    }

    if (!columnNames.includes('password_hash')) {
        db.exec('ALTER TABLE students ADD COLUMN password_hash VARCHAR(255)');
        console.log('Added password_hash column to students table');
    }

    if (!columnNames.includes('is_registered')) {
        db.exec('ALTER TABLE students ADD COLUMN is_registered BOOLEAN DEFAULT 0');
        console.log('Added is_registered column to students table');
    }

    console.log('Database tables created successfully');
};

// Seed initial data
const seedData = () => {
    // Check if sessions already exist
    const sessionCount = db.prepare('SELECT COUNT(*) as count FROM sessions').get();

    if (sessionCount.count === 0) {
        // Insert default sessions
        const sessions = [
            { name: '20-21', full_name: '2020-2021' },
            { name: '21-22', full_name: '2021-2022' },
            { name: '22-23', full_name: '2022-2023' },
            { name: '23-24', full_name: '2023-2024' },
            { name: '24-25', full_name: '2024-2025' }
        ];

        const insertSession = db.prepare(
            'INSERT INTO sessions (name, full_name) VALUES (?, ?)'
        );

        for (const session of sessions) {
            insertSession.run(session.name, session.full_name);
        }

        console.log('Default sessions created');
    }

    // Check if admin password exists
    const adminConfig = db.prepare('SELECT * FROM admin_config WHERE id = 1').get();

    if (!adminConfig) {
        // Hash and store admin password
        const adminPassword = 'Bijoy26122004@1';
        const hashedPassword = bcrypt.hashSync(adminPassword, 10);

        db.prepare('INSERT INTO admin_config (id, password_hash) VALUES (1, ?)').run(hashedPassword);
        console.log('Admin password configured');
    }
};

// Initialize database on module load
initDatabase();
seedData();

module.exports = db;
