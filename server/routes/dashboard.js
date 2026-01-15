const express = require('express');
const router = express.Router();
const db = require('../config/database');

// Get dashboard statistics
router.get('/stats', (req, res) => {
    try {
        // Total students
        const totalStudents = db.prepare('SELECT COUNT(*) as count FROM students').get();

        // Total running courses (from active sessions)
        const totalCourses = db.prepare(`
            SELECT COUNT(*) as count FROM courses c
            JOIN sessions s ON c.session_id = s.id
            WHERE s.is_active = 1
        `).get();

        // Active sessions
        const activeSessions = db.prepare('SELECT COUNT(*) as count FROM sessions WHERE is_active = 1').get();

        // Today's present count
        const today = new Date().toISOString().split('T')[0];
        const todayPresent = db.prepare(`
            SELECT COUNT(DISTINCT student_id) as count FROM attendance
            WHERE date = ? AND status = 'Present'
        `).get(today);

        res.json({
            totalStudents: totalStudents.count,
            totalCourses: totalCourses.count,
            activeSessions: activeSessions.count,
            todayPresent: todayPresent.count
        });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Get all sessions for dashboard display
router.get('/sessions', (req, res) => {
    try {
        const sessions = db.prepare(`
            SELECT id, name, full_name, is_active,
                   (SELECT COUNT(*) FROM students WHERE session_id = sessions.id) as student_count
            FROM sessions
            ORDER BY name DESC
        `).all();

        res.json(sessions);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

module.exports = router;
