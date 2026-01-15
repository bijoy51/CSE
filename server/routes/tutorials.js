const express = require('express');
const router = express.Router();
const db = require('../config/database');
const { teacherAuth } = require('../middleware/teacherAuth');

// Get all tutorial marks for a course
router.get('/:courseId', teacherAuth, (req, res) => {
    try {
        const { courseId } = req.params;

        // Verify course exists and teacher is assigned
        const course = db.prepare('SELECT * FROM courses WHERE id = ?').get(courseId);
        if (!course) {
            return res.status(404).json({ error: 'Course not found' });
        }

        if (course.teacher_id !== req.teacher.id) {
            return res.status(403).json({ error: 'You are not assigned to this course' });
        }

        // Get all students for this session
        const students = db.prepare(`
            SELECT s.id, s.roll_number, s.name, s.year
            FROM students s
            WHERE s.session_id = ?
            ORDER BY s.year, s.roll_number
        `).all(course.session_id);

        // Get all tutorials for these students in this course
        const tutorials = db.prepare(`
            SELECT student_id, tutorial_number, marks, max_marks
            FROM tutorials
            WHERE course_id = ?
        `).all(courseId);

        // Create a map for quick lookup
        const tutorialMap = {};
        tutorials.forEach(t => {
            if (!tutorialMap[t.student_id]) {
                tutorialMap[t.student_id] = {};
            }
            tutorialMap[t.student_id][t.tutorial_number] = {
                marks: t.marks,
                max_marks: t.max_marks
            };
        });

        // Combine students with their tutorial marks
        const studentsWithTutorials = students.map(student => ({
            ...student,
            tutorials: {
                1: tutorialMap[student.id]?.[1] || { marks: null, max_marks: 10 },
                2: tutorialMap[student.id]?.[2] || { marks: null, max_marks: 10 },
                3: tutorialMap[student.id]?.[3] || { marks: null, max_marks: 10 },
                4: tutorialMap[student.id]?.[4] || { marks: null, max_marks: 10 }
            }
        }));

        res.json({
            course,
            students: studentsWithTutorials
        });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Update tutorial marks
router.put('/', teacherAuth, (req, res) => {
    try {
        const { course_id, student_id, tutorial_number, marks, max_marks = 10 } = req.body;

        if (!course_id || !student_id || !tutorial_number) {
            return res.status(400).json({
                error: 'course_id, student_id, and tutorial_number are required'
            });
        }

        if (tutorial_number < 1 || tutorial_number > 4) {
            return res.status(400).json({ error: 'tutorial_number must be between 1 and 4' });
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

        // Validate marks
        if (marks !== null && marks !== undefined) {
            if (marks < 0 || marks > max_marks) {
                return res.status(400).json({ error: `Marks must be between 0 and ${max_marks}` });
            }
        }

        // Check if tutorial entry exists
        const existing = db.prepare(
            'SELECT id FROM tutorials WHERE student_id = ? AND course_id = ? AND tutorial_number = ?'
        ).get(student_id, course_id, tutorial_number);

        if (existing) {
            // Update existing
            db.prepare(`
                UPDATE tutorials
                SET marks = ?, max_marks = ?, updated_at = CURRENT_TIMESTAMP, updated_by = ?
                WHERE id = ?
            `).run(marks, max_marks, req.teacher.id, existing.id);

            res.json({ message: 'Tutorial marks updated', id: existing.id });
        } else {
            // Insert new
            const result = db.prepare(`
                INSERT INTO tutorials (student_id, course_id, tutorial_number, marks, max_marks, updated_by)
                VALUES (?, ?, ?, ?, ?, ?)
            `).run(student_id, course_id, tutorial_number, marks, max_marks, req.teacher.id);

            res.status(201).json({ message: 'Tutorial marks added', id: result.lastInsertRowid });
        }
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Bulk update tutorial marks
router.put('/bulk', teacherAuth, (req, res) => {
    try {
        const { course_id, marks_list } = req.body;

        if (!course_id || !marks_list || !Array.isArray(marks_list)) {
            return res.status(400).json({ error: 'course_id and marks_list array are required' });
        }

        // Verify course exists and teacher is assigned
        const course = db.prepare('SELECT * FROM courses WHERE id = ?').get(course_id);
        if (!course) {
            return res.status(404).json({ error: 'Course not found' });
        }

        if (course.teacher_id !== req.teacher.id) {
            return res.status(403).json({ error: 'You are not assigned to this course' });
        }

        const results = { success: 0, failed: 0, errors: [] };

        for (const item of marks_list) {
            try {
                const { student_id, tutorial_number, marks, max_marks = 10 } = item;

                if (!student_id || !tutorial_number) {
                    results.failed++;
                    results.errors.push('Missing student_id or tutorial_number');
                    continue;
                }

                // Check if exists
                const existing = db.prepare(
                    'SELECT id FROM tutorials WHERE student_id = ? AND course_id = ? AND tutorial_number = ?'
                ).get(student_id, course_id, tutorial_number);

                if (existing) {
                    db.prepare(`
                        UPDATE tutorials
                        SET marks = ?, max_marks = ?, updated_at = CURRENT_TIMESTAMP, updated_by = ?
                        WHERE id = ?
                    `).run(marks, max_marks, req.teacher.id, existing.id);
                } else {
                    db.prepare(`
                        INSERT INTO tutorials (student_id, course_id, tutorial_number, marks, max_marks, updated_by)
                        VALUES (?, ?, ?, ?, ?, ?)
                    `).run(student_id, course_id, tutorial_number, marks, max_marks, req.teacher.id);
                }

                results.success++;
            } catch (err) {
                results.failed++;
                results.errors.push(err.message);
            }
        }

        res.json({
            message: `Updated ${results.success} tutorial records, ${results.failed} failed`,
            ...results
        });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Update max marks for a tutorial number in a course
router.put('/max-marks', teacherAuth, (req, res) => {
    try {
        const { course_id, tutorial_number, max_marks } = req.body;

        if (!course_id || !tutorial_number || max_marks === undefined) {
            return res.status(400).json({
                error: 'course_id, tutorial_number, and max_marks are required'
            });
        }

        // Verify course exists and teacher is assigned
        const course = db.prepare('SELECT * FROM courses WHERE id = ?').get(course_id);
        if (!course) {
            return res.status(404).json({ error: 'Course not found' });
        }

        if (course.teacher_id !== req.teacher.id) {
            return res.status(403).json({ error: 'You are not assigned to this course' });
        }

        // Update all tutorial entries for this course and tutorial number
        db.prepare(`
            UPDATE tutorials
            SET max_marks = ?, updated_at = CURRENT_TIMESTAMP
            WHERE course_id = ? AND tutorial_number = ?
        `).run(max_marks, course_id, tutorial_number);

        res.json({ message: 'Max marks updated for all students' });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

module.exports = router;
