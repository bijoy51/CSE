const express = require('express');
const router = express.Router();
const db = require('../config/database');
const { teacherAuth } = require('../middleware/teacherAuth');

// Get attendance for a course on a specific date
router.get('/:courseId/:date', teacherAuth, (req, res) => {
    try {
        const { courseId, date } = req.params;

        // Verify teacher is assigned to this course
        const course = db.prepare('SELECT * FROM courses WHERE id = ?').get(courseId);
        if (!course) {
            return res.status(404).json({ error: 'Course not found' });
        }

        if (course.teacher_id !== req.teacher.id) {
            return res.status(403).json({ error: 'You are not assigned to this course' });
        }

        // Get all students for this session
        const students = db.prepare(`
            SELECT s.id, s.roll_number, s.name, s.year, s.photo_path
            FROM students s
            WHERE s.session_id = ?
            ORDER BY s.year, s.roll_number
        `).all(course.session_id);

        // Get attendance for the date
        const attendance = db.prepare(`
            SELECT student_id, status, marked_at, match_confidence, manual_override
            FROM attendance
            WHERE course_id = ? AND date = ?
        `).all(courseId, date);

        // Create a map for quick lookup
        const attendanceMap = {};
        attendance.forEach(a => {
            attendanceMap[a.student_id] = a;
        });

        // Combine students with their attendance
        const studentsWithAttendance = students.map(student => ({
            ...student,
            attendance: attendanceMap[student.id] || null
        }));

        res.json({
            course,
            date,
            students: studentsWithAttendance,
            summary: {
                total: students.length,
                present: attendance.filter(a => a.status === 'Present').length,
                absent: attendance.filter(a => a.status === 'Absent').length,
                unmarked: students.length - attendance.length
            }
        });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Get attendance summary for a course
router.get('/:courseId/summary', teacherAuth, (req, res) => {
    try {
        const { courseId } = req.params;

        const course = db.prepare('SELECT * FROM courses WHERE id = ?').get(courseId);
        if (!course) {
            return res.status(404).json({ error: 'Course not found' });
        }

        // Get attendance summary per student
        const summary = db.prepare(`
            SELECT s.id, s.roll_number, s.name, s.year,
                   COUNT(a.id) as total_classes,
                   SUM(CASE WHEN a.status = 'Present' THEN 1 ELSE 0 END) as present_count
            FROM students s
            LEFT JOIN attendance a ON s.id = a.student_id AND a.course_id = ?
            WHERE s.session_id = ?
            GROUP BY s.id
            ORDER BY s.year, s.roll_number
        `).all(courseId, course.session_id);

        res.json(summary);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Mark attendance
router.post('/', teacherAuth, (req, res) => {
    try {
        const { student_id, course_id, status, match_confidence, manual_override = false } = req.body;

        if (!student_id || !course_id || !status) {
            return res.status(400).json({ error: 'student_id, course_id, and status are required' });
        }

        if (!['Present', 'Absent'].includes(status)) {
            return res.status(400).json({ error: 'Status must be "Present" or "Absent"' });
        }

        // Verify course exists and teacher is assigned
        const course = db.prepare('SELECT * FROM courses WHERE id = ?').get(course_id);
        if (!course) {
            return res.status(404).json({ error: 'Course not found' });
        }

        if (course.teacher_id !== req.teacher.id) {
            return res.status(403).json({ error: 'You are not assigned to this course' });
        }

        // Verify student exists
        const student = db.prepare('SELECT * FROM students WHERE id = ?').get(student_id);
        if (!student) {
            return res.status(404).json({ error: 'Student not found' });
        }

        const today = new Date().toISOString().split('T')[0];

        // Check if attendance already exists for today
        const existing = db.prepare(
            'SELECT id FROM attendance WHERE student_id = ? AND course_id = ? AND date = ?'
        ).get(student_id, course_id, today);

        if (existing) {
            // Update existing attendance
            db.prepare(`
                UPDATE attendance
                SET status = ?, marked_at = CURRENT_TIMESTAMP,
                    match_confidence = ?, manual_override = ?, marked_by = ?
                WHERE id = ?
            `).run(status, match_confidence || null, manual_override ? 1 : 0, req.teacher.id, existing.id);

            res.json({
                message: 'Attendance updated',
                id: existing.id,
                student_id,
                status,
                date: today
            });
        } else {
            // Insert new attendance
            const result = db.prepare(`
                INSERT INTO attendance (student_id, course_id, date, status, marked_by, match_confidence, manual_override)
                VALUES (?, ?, ?, ?, ?, ?, ?)
            `).run(student_id, course_id, today, status, req.teacher.id, match_confidence || null, manual_override ? 1 : 0);

            res.status(201).json({
                message: 'Attendance marked',
                id: result.lastInsertRowid,
                student_id,
                status,
                date: today
            });
        }
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Bulk mark attendance
router.post('/bulk', teacherAuth, (req, res) => {
    try {
        const { course_id, attendance_list } = req.body;

        if (!course_id || !attendance_list || !Array.isArray(attendance_list)) {
            return res.status(400).json({ error: 'course_id and attendance_list array are required' });
        }

        // Verify course exists and teacher is assigned
        const course = db.prepare('SELECT * FROM courses WHERE id = ?').get(course_id);
        if (!course) {
            return res.status(404).json({ error: 'Course not found' });
        }

        if (course.teacher_id !== req.teacher.id) {
            return res.status(403).json({ error: 'You are not assigned to this course' });
        }

        const today = new Date().toISOString().split('T')[0];
        const results = { success: 0, failed: 0, errors: [] };

        for (const item of attendance_list) {
            try {
                const { student_id, status, match_confidence, manual_override = false } = item;

                if (!student_id || !status) {
                    results.failed++;
                    results.errors.push(`Missing student_id or status`);
                    continue;
                }

                // Check if attendance already exists
                const existing = db.prepare(
                    'SELECT id FROM attendance WHERE student_id = ? AND course_id = ? AND date = ?'
                ).get(student_id, course_id, today);

                if (existing) {
                    db.prepare(`
                        UPDATE attendance
                        SET status = ?, marked_at = CURRENT_TIMESTAMP,
                            match_confidence = ?, manual_override = ?, marked_by = ?
                        WHERE id = ?
                    `).run(status, match_confidence || null, manual_override ? 1 : 0, req.teacher.id, existing.id);
                } else {
                    db.prepare(`
                        INSERT INTO attendance (student_id, course_id, date, status, marked_by, match_confidence, manual_override)
                        VALUES (?, ?, ?, ?, ?, ?, ?)
                    `).run(student_id, course_id, today, status, req.teacher.id, match_confidence || null, manual_override ? 1 : 0);
                }

                results.success++;
            } catch (err) {
                results.failed++;
                results.errors.push(err.message);
            }
        }

        res.json({
            message: `Marked ${results.success} attendance records, ${results.failed} failed`,
            ...results
        });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Update single attendance record
router.put('/:id', teacherAuth, (req, res) => {
    try {
        const { id } = req.params;
        const { status, manual_override } = req.body;

        const attendance = db.prepare(`
            SELECT a.*, c.teacher_id
            FROM attendance a
            JOIN courses c ON a.course_id = c.id
            WHERE a.id = ?
        `).get(id);

        if (!attendance) {
            return res.status(404).json({ error: 'Attendance record not found' });
        }

        if (attendance.teacher_id !== req.teacher.id) {
            return res.status(403).json({ error: 'You are not assigned to this course' });
        }

        db.prepare(`
            UPDATE attendance
            SET status = COALESCE(?, status),
                manual_override = COALESCE(?, manual_override),
                marked_at = CURRENT_TIMESTAMP,
                marked_by = ?
            WHERE id = ?
        `).run(status, manual_override !== undefined ? (manual_override ? 1 : 0) : null, req.teacher.id, id);

        res.json({ message: 'Attendance updated successfully' });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

module.exports = router;
