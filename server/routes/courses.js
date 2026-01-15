const express = require('express');
const router = express.Router();
const db = require('../config/database');
const { adminAuth } = require('../middleware/adminAuth');

// Get all courses
router.get('/', (req, res) => {
    try {
        const courses = db.prepare(`
            SELECT c.*, s.name as session_name, s.full_name as session_full_name,
                   t.name as teacher_name, t.user_id as teacher_user_id
            FROM courses c
            JOIN sessions s ON c.session_id = s.id
            LEFT JOIN teachers t ON c.teacher_id = t.id
            ORDER BY s.name DESC, c.year, c.course_code
        `).all();

        res.json(courses);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Get courses by session
router.get('/session/:sessionId', (req, res) => {
    try {
        const { sessionId } = req.params;

        const courses = db.prepare(`
            SELECT c.*, t.name as teacher_name, t.user_id as teacher_user_id
            FROM courses c
            LEFT JOIN teachers t ON c.teacher_id = t.id
            WHERE c.session_id = ?
            ORDER BY c.year, c.course_code
        `).all(sessionId);

        res.json(courses);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Get single course
router.get('/:id', (req, res) => {
    try {
        const { id } = req.params;

        const course = db.prepare(`
            SELECT c.*, s.name as session_name, s.full_name as session_full_name,
                   t.name as teacher_name, t.user_id as teacher_user_id
            FROM courses c
            JOIN sessions s ON c.session_id = s.id
            LEFT JOIN teachers t ON c.teacher_id = t.id
            WHERE c.id = ?
        `).get(id);

        if (!course) {
            return res.status(404).json({ error: 'Course not found' });
        }

        res.json(course);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Create new course (admin only)
router.post('/', adminAuth, (req, res) => {
    try {
        const { session_id, course_code, course_title, year, teacher_id } = req.body;

        if (!session_id || !course_code || !course_title || !year) {
            return res.status(400).json({
                error: 'session_id, course_code, course_title, and year are required'
            });
        }

        // Verify session exists
        const session = db.prepare('SELECT id FROM sessions WHERE id = ?').get(session_id);
        if (!session) {
            return res.status(400).json({ error: 'Session not found' });
        }

        // Verify teacher exists if provided
        if (teacher_id) {
            const teacher = db.prepare('SELECT id FROM teachers WHERE id = ?').get(teacher_id);
            if (!teacher) {
                return res.status(400).json({ error: 'Teacher not found' });
            }
        }

        // Check if course already exists in this session
        const existing = db.prepare(
            'SELECT id FROM courses WHERE session_id = ? AND course_code = ?'
        ).get(session_id, course_code);
        if (existing) {
            return res.status(400).json({ error: 'Course with this code already exists in this session' });
        }

        const result = db.prepare(`
            INSERT INTO courses (session_id, course_code, course_title, year, teacher_id)
            VALUES (?, ?, ?, ?, ?)
        `).run(session_id, course_code, course_title, year, teacher_id || null);

        res.status(201).json({
            id: result.lastInsertRowid,
            session_id,
            course_code,
            course_title,
            year,
            teacher_id,
            message: 'Course created successfully'
        });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Update course (admin only)
router.put('/:id', adminAuth, (req, res) => {
    try {
        const { id } = req.params;
        const { course_code, course_title, year, teacher_id } = req.body;

        const course = db.prepare('SELECT * FROM courses WHERE id = ?').get(id);
        if (!course) {
            return res.status(404).json({ error: 'Course not found' });
        }

        // Verify teacher exists if provided
        if (teacher_id) {
            const teacher = db.prepare('SELECT id FROM teachers WHERE id = ?').get(teacher_id);
            if (!teacher) {
                return res.status(400).json({ error: 'Teacher not found' });
            }
        }

        db.prepare(`
            UPDATE courses
            SET course_code = COALESCE(?, course_code),
                course_title = COALESCE(?, course_title),
                year = COALESCE(?, year),
                teacher_id = ?
            WHERE id = ?
        `).run(course_code, course_title, year, teacher_id !== undefined ? teacher_id : course.teacher_id, id);

        res.json({ message: 'Course updated successfully' });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Delete course (admin only)
router.delete('/:id', adminAuth, (req, res) => {
    try {
        const { id } = req.params;

        const course = db.prepare('SELECT * FROM courses WHERE id = ?').get(id);
        if (!course) {
            return res.status(404).json({ error: 'Course not found' });
        }

        db.prepare('DELETE FROM courses WHERE id = ?').run(id);

        res.json({ message: 'Course deleted successfully' });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

module.exports = router;
