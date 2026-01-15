const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('../config/database');
const { adminAuth } = require('../middleware/adminAuth');
const { JWT_SECRET } = require('../middleware/teacherAuth');

// Get all teachers (admin only)
router.get('/', adminAuth, (req, res) => {
    try {
        const teachers = db.prepare(`
            SELECT id, name, user_id, created_at
            FROM teachers
            ORDER BY name
        `).all();

        // Get assigned courses for each teacher
        const teachersWithCourses = teachers.map(teacher => {
            const courses = db.prepare(`
                SELECT c.id, c.course_code, c.course_title, s.name as session_name
                FROM courses c
                JOIN sessions s ON c.session_id = s.id
                WHERE c.teacher_id = ?
            `).all(teacher.id);

            return { ...teacher, courses };
        });

        res.json(teachersWithCourses);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Teacher login
router.post('/login', (req, res) => {
    try {
        const { user_id, password, course_id } = req.body;

        if (!user_id || !password) {
            return res.status(400).json({ error: 'User ID and password are required' });
        }

        // Find teacher
        const teacher = db.prepare('SELECT * FROM teachers WHERE user_id = ?').get(user_id);

        if (!teacher) {
            return res.status(401).json({ error: 'Invalid credentials' });
        }

        // Verify password
        const isValid = bcrypt.compareSync(password, teacher.password_hash);

        if (!isValid) {
            return res.status(401).json({ error: 'Invalid credentials' });
        }

        // If course_id is provided, verify teacher is assigned to this course
        if (course_id) {
            const course = db.prepare('SELECT * FROM courses WHERE id = ? AND teacher_id = ?').get(course_id, teacher.id);
            if (!course) {
                return res.status(403).json({ error: 'You are not assigned to this course' });
            }
        }

        // Generate JWT token
        const token = jwt.sign(
            {
                id: teacher.id,
                user_id: teacher.user_id,
                name: teacher.name,
                role: 'teacher'
            },
            JWT_SECRET,
            { expiresIn: '8h' }
        );

        res.json({
            message: 'Login successful',
            token,
            teacher: {
                id: teacher.id,
                name: teacher.name,
                user_id: teacher.user_id
            }
        });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Create new teacher (admin only)
router.post('/', adminAuth, (req, res) => {
    try {
        const { name, user_id, password } = req.body;

        if (!name || !user_id || !password) {
            return res.status(400).json({ error: 'Name, user_id, and password are required' });
        }

        // Check if user_id already exists
        const existing = db.prepare('SELECT id FROM teachers WHERE user_id = ?').get(user_id);
        if (existing) {
            return res.status(400).json({ error: 'User ID already exists' });
        }

        // Hash password
        const hashedPassword = bcrypt.hashSync(password, 10);

        const result = db.prepare(`
            INSERT INTO teachers (name, user_id, password_hash)
            VALUES (?, ?, ?)
        `).run(name, user_id, hashedPassword);

        res.status(201).json({
            id: result.lastInsertRowid,
            name,
            user_id,
            message: 'Teacher created successfully'
        });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Update teacher (admin only)
router.put('/:id', adminAuth, (req, res) => {
    try {
        const { id } = req.params;
        const { name, user_id, password } = req.body;

        const teacher = db.prepare('SELECT * FROM teachers WHERE id = ?').get(id);
        if (!teacher) {
            return res.status(404).json({ error: 'Teacher not found' });
        }

        // Check if new user_id conflicts with another teacher
        if (user_id && user_id !== teacher.user_id) {
            const existing = db.prepare('SELECT id FROM teachers WHERE user_id = ? AND id != ?').get(user_id, id);
            if (existing) {
                return res.status(400).json({ error: 'User ID already exists' });
            }
        }

        // Update with or without password
        if (password) {
            const hashedPassword = bcrypt.hashSync(password, 10);
            db.prepare(`
                UPDATE teachers
                SET name = COALESCE(?, name),
                    user_id = COALESCE(?, user_id),
                    password_hash = ?
                WHERE id = ?
            `).run(name, user_id, hashedPassword, id);
        } else {
            db.prepare(`
                UPDATE teachers
                SET name = COALESCE(?, name),
                    user_id = COALESCE(?, user_id)
                WHERE id = ?
            `).run(name, user_id, id);
        }

        res.json({ message: 'Teacher updated successfully' });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Delete teacher (admin only)
router.delete('/:id', adminAuth, (req, res) => {
    try {
        const { id } = req.params;

        const teacher = db.prepare('SELECT * FROM teachers WHERE id = ?').get(id);
        if (!teacher) {
            return res.status(404).json({ error: 'Teacher not found' });
        }

        db.prepare('DELETE FROM teachers WHERE id = ?').run(id);

        res.json({ message: 'Teacher deleted successfully' });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

module.exports = router;
