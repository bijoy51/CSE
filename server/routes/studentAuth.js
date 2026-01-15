const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('../config/database');

const JWT_SECRET = process.env.JWT_SECRET || 'cse_department_secret_key_2024';

// Student Signup
router.post('/signup', (req, res) => {
    try {
        const { roll_number, name, email, password, session_id } = req.body;

        // Validate required fields
        if (!roll_number || !name || !email || !password || !session_id) {
            return res.status(400).json({
                error: 'All fields are required: roll_number, name, email, password, session_id'
            });
        }

        // Validate email format
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(email)) {
            return res.status(400).json({ error: 'Invalid email format' });
        }

        // Check if session exists
        const session = db.prepare('SELECT * FROM sessions WHERE id = ?').get(session_id);
        if (!session) {
            return res.status(400).json({ error: 'Invalid session' });
        }

        // Check if email already exists
        const existingEmail = db.prepare('SELECT id FROM students WHERE email = ?').get(email);
        if (existingEmail) {
            return res.status(400).json({ error: 'Email already registered' });
        }

        // Check if roll number already exists in this session
        const existingRoll = db.prepare(
            'SELECT id FROM students WHERE roll_number = ? AND session_id = ?'
        ).get(roll_number, session_id);
        if (existingRoll) {
            return res.status(400).json({ error: 'Roll number already exists in this session' });
        }

        // Determine year based on session (simple logic - can be adjusted)
        // For now, default to year 1
        const year = 1;

        // Hash password
        const password_hash = bcrypt.hashSync(password, 10);

        // Insert student
        const result = db.prepare(`
            INSERT INTO students (roll_number, name, email, password_hash, session_id, year, is_registered)
            VALUES (?, ?, ?, ?, ?, ?, 1)
        `).run(roll_number, name, email, password_hash, session_id, year);

        // Generate JWT token
        const token = jwt.sign(
            {
                id: result.lastInsertRowid,
                roll_number,
                name,
                email,
                session_id,
                role: 'student'
            },
            JWT_SECRET,
            { expiresIn: '7d' }
        );

        res.status(201).json({
            message: 'Signup successful',
            token,
            student: {
                id: result.lastInsertRowid,
                roll_number,
                name,
                email,
                session_id,
                session_name: session.name,
                year
            }
        });
    } catch (error) {
        console.error('Signup error:', error);
        res.status(500).json({ error: error.message });
    }
});

// Student Login
router.post('/login', (req, res) => {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            return res.status(400).json({ error: 'Email and password are required' });
        }

        // Find student by email
        const student = db.prepare(`
            SELECT s.*, ses.name as session_name, ses.full_name as session_full_name
            FROM students s
            JOIN sessions ses ON s.session_id = ses.id
            WHERE s.email = ? AND s.is_registered = 1
        `).get(email);

        if (!student) {
            return res.status(401).json({ error: 'Invalid email or password' });
        }

        // Verify password
        const isValid = bcrypt.compareSync(password, student.password_hash);
        if (!isValid) {
            return res.status(401).json({ error: 'Invalid email or password' });
        }

        // Generate JWT token
        const token = jwt.sign(
            {
                id: student.id,
                roll_number: student.roll_number,
                name: student.name,
                email: student.email,
                session_id: student.session_id,
                role: 'student'
            },
            JWT_SECRET,
            { expiresIn: '7d' }
        );

        res.json({
            message: 'Login successful',
            token,
            student: {
                id: student.id,
                roll_number: student.roll_number,
                name: student.name,
                email: student.email,
                session_id: student.session_id,
                session_name: student.session_name,
                session_full_name: student.session_full_name,
                year: student.year
            }
        });
    } catch (error) {
        console.error('Login error:', error);
        res.status(500).json({ error: error.message });
    }
});

// Verify student token
router.post('/verify', (req, res) => {
    try {
        const token = req.header('Authorization')?.replace('Bearer ', '');

        if (!token) {
            return res.status(401).json({ error: 'No token provided' });
        }

        const decoded = jwt.verify(token, JWT_SECRET);

        if (decoded.role !== 'student') {
            return res.status(403).json({ error: 'Invalid token' });
        }

        // Get fresh student data
        const student = db.prepare(`
            SELECT s.id, s.roll_number, s.name, s.email, s.session_id, s.year,
                   ses.name as session_name, ses.full_name as session_full_name
            FROM students s
            JOIN sessions ses ON s.session_id = ses.id
            WHERE s.id = ?
        `).get(decoded.id);

        if (!student) {
            return res.status(404).json({ error: 'Student not found' });
        }

        res.json({ valid: true, student });
    } catch (error) {
        res.status(401).json({ error: 'Invalid token' });
    }
});

// Get student's own dashboard data
router.get('/dashboard', (req, res) => {
    try {
        const token = req.header('Authorization')?.replace('Bearer ', '');

        if (!token) {
            return res.status(401).json({ error: 'No token provided' });
        }

        const decoded = jwt.verify(token, JWT_SECRET);

        if (decoded.role !== 'student') {
            return res.status(403).json({ error: 'Access denied' });
        }

        // Get student info
        const student = db.prepare(`
            SELECT s.id, s.roll_number, s.name, s.email, s.session_id, s.year, s.photo_path,
                   ses.name as session_name, ses.full_name as session_full_name
            FROM students s
            JOIN sessions ses ON s.session_id = ses.id
            WHERE s.id = ?
        `).get(decoded.id);

        if (!student) {
            return res.status(404).json({ error: 'Student not found' });
        }

        // Get courses for this session
        const courses = db.prepare(`
            SELECT c.id, c.course_code, c.course_title, c.year, t.name as teacher_name
            FROM courses c
            LEFT JOIN teachers t ON c.teacher_id = t.id
            WHERE c.session_id = ?
            ORDER BY c.year, c.course_code
        `).all(student.session_id);

        // Get attendance for this student
        const attendance = db.prepare(`
            SELECT a.course_id, c.course_code, c.course_title,
                   COUNT(*) as total_classes,
                   SUM(CASE WHEN a.status = 'Present' THEN 1 ELSE 0 END) as present_count
            FROM attendance a
            JOIN courses c ON a.course_id = c.id
            WHERE a.student_id = ?
            GROUP BY a.course_id
        `).all(student.id);

        // Get tutorial marks for this student
        const tutorials = db.prepare(`
            SELECT t.course_id, c.course_code, c.course_title,
                   t.tutorial_number, t.marks, t.max_marks
            FROM tutorials t
            JOIN courses c ON t.course_id = c.id
            WHERE t.student_id = ?
            ORDER BY c.course_code, t.tutorial_number
        `).all(student.id);

        // Group tutorials by course
        const tutorialsByCourse = {};
        tutorials.forEach(t => {
            if (!tutorialsByCourse[t.course_id]) {
                tutorialsByCourse[t.course_id] = {
                    course_code: t.course_code,
                    course_title: t.course_title,
                    tutorials: []
                };
            }
            tutorialsByCourse[t.course_id].tutorials.push({
                number: t.tutorial_number,
                marks: t.marks,
                max_marks: t.max_marks
            });
        });

        res.json({
            student,
            courses,
            attendance,
            tutorials: Object.values(tutorialsByCourse)
        });
    } catch (error) {
        console.error('Dashboard error:', error);
        res.status(500).json({ error: error.message });
    }
});

module.exports = router;
