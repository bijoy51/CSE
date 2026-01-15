const express = require('express');
const router = express.Router();
const db = require('../config/database');
const { adminAuth } = require('../middleware/adminAuth');

// Get all sessions
router.get('/', (req, res) => {
    try {
        const sessions = db.prepare(`
            SELECT id, name, full_name, is_active, created_at,
                   (SELECT COUNT(*) FROM students WHERE session_id = sessions.id) as student_count,
                   (SELECT COUNT(*) FROM courses WHERE session_id = sessions.id) as course_count
            FROM sessions
            ORDER BY name DESC
        `).all();

        res.json(sessions);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Get session details with students, attendance, and tutorials
router.get('/:id/details', (req, res) => {
    try {
        const { id } = req.params;

        // Get session info
        const session = db.prepare('SELECT * FROM sessions WHERE id = ?').get(id);

        if (!session) {
            return res.status(404).json({ error: 'Session not found' });
        }

        // Get courses for this session
        const courses = db.prepare(`
            SELECT c.*, t.name as teacher_name
            FROM courses c
            LEFT JOIN teachers t ON c.teacher_id = t.id
            WHERE c.session_id = ?
            ORDER BY c.year, c.course_code
        `).all(id);

        // Get students with their attendance and tutorial data
        const students = db.prepare(`
            SELECT id, roll_number, name, year, photo_path
            FROM students
            WHERE session_id = ?
            ORDER BY year, roll_number
        `).all(id);

        // For each student, get attendance counts per course and tutorial marks
        const studentsWithData = students.map(student => {
            // Get attendance counts per course
            const attendanceCounts = db.prepare(`
                SELECT course_id,
                       SUM(CASE WHEN status = 'Present' THEN 1 ELSE 0 END) as present_count,
                       COUNT(*) as total_count
                FROM attendance
                WHERE student_id = ?
                GROUP BY course_id
            `).all(student.id);

            // Get tutorial marks per course
            const tutorialMarks = db.prepare(`
                SELECT course_id, tutorial_number, marks, max_marks
                FROM tutorials
                WHERE student_id = ?
                ORDER BY course_id, tutorial_number
            `).all(student.id);

            return {
                ...student,
                attendance: attendanceCounts,
                tutorials: tutorialMarks
            };
        });

        res.json({
            session,
            courses,
            students: studentsWithData
        });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Create new session (admin only)
router.post('/', adminAuth, (req, res) => {
    try {
        const { name, full_name, is_active = true } = req.body;

        if (!name || !full_name) {
            return res.status(400).json({ error: 'Name and full_name are required' });
        }

        // Check if session already exists
        const existing = db.prepare('SELECT id FROM sessions WHERE name = ?').get(name);
        if (existing) {
            return res.status(400).json({ error: 'Session with this name already exists' });
        }

        const result = db.prepare(
            'INSERT INTO sessions (name, full_name, is_active) VALUES (?, ?, ?)'
        ).run(name, full_name, is_active ? 1 : 0);

        res.status(201).json({
            id: result.lastInsertRowid,
            name,
            full_name,
            is_active,
            message: 'Session created successfully'
        });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Update session (admin only)
router.put('/:id', adminAuth, (req, res) => {
    try {
        const { id } = req.params;
        const { name, full_name, is_active } = req.body;

        const session = db.prepare('SELECT * FROM sessions WHERE id = ?').get(id);
        if (!session) {
            return res.status(404).json({ error: 'Session not found' });
        }

        db.prepare(`
            UPDATE sessions
            SET name = COALESCE(?, name),
                full_name = COALESCE(?, full_name),
                is_active = COALESCE(?, is_active)
            WHERE id = ?
        `).run(name, full_name, is_active !== undefined ? (is_active ? 1 : 0) : null, id);

        res.json({ message: 'Session updated successfully' });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Delete session (admin only)
router.delete('/:id', adminAuth, (req, res) => {
    try {
        const { id } = req.params;

        const session = db.prepare('SELECT * FROM sessions WHERE id = ?').get(id);
        if (!session) {
            return res.status(404).json({ error: 'Session not found' });
        }

        // Delete session (cascades to students, courses, etc.)
        db.prepare('DELETE FROM sessions WHERE id = ?').run(id);

        res.json({ message: 'Session deleted successfully' });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

module.exports = router;
