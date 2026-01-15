const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('../config/database');
const { adminAuth, JWT_SECRET } = require('../middleware/adminAuth');

// Admin login (password only)
router.post('/login', (req, res) => {
    try {
        const { password } = req.body;

        if (!password) {
            return res.status(400).json({ error: 'Password is required' });
        }

        // Get admin config
        const adminConfig = db.prepare('SELECT * FROM admin_config WHERE id = 1').get();

        if (!adminConfig) {
            return res.status(500).json({ error: 'Admin configuration not found' });
        }

        // Verify password
        const isValid = bcrypt.compareSync(password, adminConfig.password_hash);

        if (!isValid) {
            return res.status(401).json({ error: 'Invalid password' });
        }

        // Generate JWT token
        const token = jwt.sign(
            { role: 'admin' },
            JWT_SECRET,
            { expiresIn: '24h' }
        );

        res.json({
            message: 'Login successful',
            token
        });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Verify admin token
router.post('/verify', adminAuth, (req, res) => {
    res.json({ valid: true, role: 'admin' });
});

// Change admin password (protected)
router.put('/password', adminAuth, (req, res) => {
    try {
        const { currentPassword, newPassword } = req.body;

        if (!currentPassword || !newPassword) {
            return res.status(400).json({ error: 'Current and new password are required' });
        }

        // Get admin config
        const adminConfig = db.prepare('SELECT * FROM admin_config WHERE id = 1').get();

        // Verify current password
        const isValid = bcrypt.compareSync(currentPassword, adminConfig.password_hash);

        if (!isValid) {
            return res.status(401).json({ error: 'Current password is incorrect' });
        }

        // Hash and update new password
        const hashedPassword = bcrypt.hashSync(newPassword, 10);
        db.prepare('UPDATE admin_config SET password_hash = ? WHERE id = 1').run(hashedPassword);

        res.json({ message: 'Password updated successfully' });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

module.exports = router;
