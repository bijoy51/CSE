const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const Papa = require('papaparse');
const db = require('../config/database');
const { adminAuth } = require('../middleware/adminAuth');

// Create uploads directory if it doesn't exist
const uploadsDir = path.join(__dirname, '../../uploads/students');
if (!fs.existsSync(uploadsDir)) {
    fs.mkdirSync(uploadsDir, { recursive: true });
}

// Configure multer for file uploads
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, uploadsDir);
    },
    filename: (req, file, cb) => {
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
        cb(null, uniqueSuffix + path.extname(file.originalname));
    }
});

const upload = multer({
    storage,
    limits: { fileSize: 10 * 1024 * 1024 }, // 10MB limit
    fileFilter: (req, file, cb) => {
        if (file.fieldname === 'photo') {
            // Allow image files
            if (file.mimetype.startsWith('image/')) {
                cb(null, true);
            } else {
                cb(new Error('Only image files are allowed for photos'), false);
            }
        } else if (file.fieldname === 'csv') {
            // Allow CSV files
            if (file.mimetype === 'text/csv' || file.originalname.endsWith('.csv')) {
                cb(null, true);
            } else {
                cb(new Error('Only CSV files are allowed'), false);
            }
        } else {
            cb(null, true);
        }
    }
});

// Get students by session
router.get('/session/:sessionId', (req, res) => {
    try {
        const { sessionId } = req.params;

        const students = db.prepare(`
            SELECT id, roll_number, name, email, year, photo_path, is_registered, created_at
            FROM students
            WHERE session_id = ?
            ORDER BY year, roll_number
        `).all(sessionId);

        res.json(students);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Get face descriptors for a session (for face recognition)
router.get('/:sessionId/faces', (req, res) => {
    try {
        const { sessionId } = req.params;

        const students = db.prepare(`
            SELECT id, roll_number, name, face_descriptor
            FROM students
            WHERE session_id = ? AND face_descriptor IS NOT NULL
        `).all(sessionId);

        // Parse face descriptors
        const studentsWithDescriptors = students.map(student => ({
            id: student.id,
            roll_number: student.roll_number,
            name: student.name,
            descriptor: JSON.parse(student.face_descriptor)
        }));

        res.json(studentsWithDescriptors);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Get single student
router.get('/:id', (req, res) => {
    try {
        const { id } = req.params;

        const student = db.prepare(`
            SELECT s.*, ses.name as session_name, ses.full_name as session_full_name
            FROM students s
            JOIN sessions ses ON s.session_id = ses.id
            WHERE s.id = ?
        `).get(id);

        if (!student) {
            return res.status(404).json({ error: 'Student not found' });
        }

        res.json(student);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Create new student (admin only)
router.post('/', adminAuth, (req, res) => {
    try {
        const { roll_number, name, session_id, year } = req.body;

        if (!roll_number || !name || !session_id || !year) {
            return res.status(400).json({
                error: 'roll_number, name, session_id, and year are required'
            });
        }

        // Verify session exists
        const session = db.prepare('SELECT id FROM sessions WHERE id = ?').get(session_id);
        if (!session) {
            return res.status(400).json({ error: 'Session not found' });
        }

        // Check if roll number exists in this session
        const existing = db.prepare(
            'SELECT id FROM students WHERE roll_number = ? AND session_id = ?'
        ).get(roll_number, session_id);
        if (existing) {
            return res.status(400).json({ error: 'Roll number already exists in this session' });
        }

        const result = db.prepare(`
            INSERT INTO students (roll_number, name, session_id, year)
            VALUES (?, ?, ?, ?)
        `).run(roll_number, name, session_id, year);

        res.status(201).json({
            id: result.lastInsertRowid,
            roll_number,
            name,
            session_id,
            year,
            message: 'Student created successfully'
        });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Import students from CSV (admin only)
router.post('/import', adminAuth, upload.single('csv'), (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({ error: 'CSV file is required' });
        }

        const { session_id } = req.body;

        if (!session_id) {
            return res.status(400).json({ error: 'session_id is required' });
        }

        // Verify session exists
        const session = db.prepare('SELECT id FROM sessions WHERE id = ?').get(session_id);
        if (!session) {
            fs.unlinkSync(req.file.path);
            return res.status(400).json({ error: 'Session not found' });
        }

        // Read and parse CSV
        const csvContent = fs.readFileSync(req.file.path, 'utf8');
        const { data, errors } = Papa.parse(csvContent, {
            header: true,
            skipEmptyLines: true,
            transformHeader: (header) => header.toLowerCase().trim()
        });

        // Clean up uploaded CSV file
        fs.unlinkSync(req.file.path);

        if (errors.length > 0) {
            return res.status(400).json({ error: 'CSV parsing error', details: errors });
        }

        const results = {
            success: 0,
            failed: 0,
            errors: []
        };

        const insertStudent = db.prepare(`
            INSERT INTO students (roll_number, name, session_id, year)
            VALUES (?, ?, ?, ?)
        `);

        for (const row of data) {
            try {
                const roll_number = row.roll_number || row.roll || row.rollnumber;
                const name = row.name || row.student_name || row.studentname;
                const year = parseInt(row.year) || 1;

                if (!roll_number || !name) {
                    results.failed++;
                    results.errors.push(`Missing roll_number or name in row: ${JSON.stringify(row)}`);
                    continue;
                }

                // Check if already exists
                const existing = db.prepare(
                    'SELECT id FROM students WHERE roll_number = ? AND session_id = ?'
                ).get(roll_number, session_id);

                if (existing) {
                    results.failed++;
                    results.errors.push(`Roll number ${roll_number} already exists`);
                    continue;
                }

                insertStudent.run(roll_number, name, session_id, year);
                results.success++;
            } catch (err) {
                results.failed++;
                results.errors.push(`Error processing row: ${err.message}`);
            }
        }

        res.json({
            message: `Imported ${results.success} students, ${results.failed} failed`,
            ...results
        });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Upload student photo (admin only)
router.post('/:id/photo', adminAuth, upload.single('photo'), async (req, res) => {
    try {
        const { id } = req.params;

        if (!req.file) {
            return res.status(400).json({ error: 'Photo file is required' });
        }

        const student = db.prepare('SELECT * FROM students WHERE id = ?').get(id);
        if (!student) {
            fs.unlinkSync(req.file.path);
            return res.status(404).json({ error: 'Student not found' });
        }

        // Delete old photo if exists
        if (student.photo_path) {
            const oldPhotoPath = path.join(__dirname, '../../', student.photo_path);
            if (fs.existsSync(oldPhotoPath)) {
                fs.unlinkSync(oldPhotoPath);
            }
        }

        const photoPath = `uploads/students/${req.file.filename}`;

        // Update student with new photo path
        db.prepare('UPDATE students SET photo_path = ? WHERE id = ?').run(photoPath, id);

        // Face descriptor will be extracted on the client side and sent via another endpoint
        res.json({
            message: 'Photo uploaded successfully',
            photo_path: photoPath
        });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Update face descriptor (admin only)
router.put('/:id/face-descriptor', adminAuth, (req, res) => {
    try {
        const { id } = req.params;
        const { face_descriptor } = req.body;

        if (!face_descriptor || !Array.isArray(face_descriptor)) {
            return res.status(400).json({ error: 'Valid face_descriptor array is required' });
        }

        const student = db.prepare('SELECT * FROM students WHERE id = ?').get(id);
        if (!student) {
            return res.status(404).json({ error: 'Student not found' });
        }

        db.prepare('UPDATE students SET face_descriptor = ? WHERE id = ?')
            .run(JSON.stringify(face_descriptor), id);

        res.json({ message: 'Face descriptor updated successfully' });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Update student (admin only)
router.put('/:id', adminAuth, (req, res) => {
    try {
        const { id } = req.params;
        const { roll_number, name, year } = req.body;

        const student = db.prepare('SELECT * FROM students WHERE id = ?').get(id);
        if (!student) {
            return res.status(404).json({ error: 'Student not found' });
        }

        db.prepare(`
            UPDATE students
            SET roll_number = COALESCE(?, roll_number),
                name = COALESCE(?, name),
                year = COALESCE(?, year)
            WHERE id = ?
        `).run(roll_number, name, year, id);

        res.json({ message: 'Student updated successfully' });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Delete student (admin only)
router.delete('/:id', adminAuth, (req, res) => {
    try {
        const { id } = req.params;

        const student = db.prepare('SELECT * FROM students WHERE id = ?').get(id);
        if (!student) {
            return res.status(404).json({ error: 'Student not found' });
        }

        // Delete photo if exists
        if (student.photo_path) {
            const photoPath = path.join(__dirname, '../../', student.photo_path);
            if (fs.existsSync(photoPath)) {
                fs.unlinkSync(photoPath);
            }
        }

        db.prepare('DELETE FROM students WHERE id = ?').run(id);

        res.json({ message: 'Student deleted successfully' });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

module.exports = router;
