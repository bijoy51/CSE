const jwt = require('jsonwebtoken');

const JWT_SECRET = process.env.JWT_SECRET || 'cse_department_secret_key_2024';

const teacherAuth = (req, res, next) => {
    try {
        const token = req.header('Authorization')?.replace('Bearer ', '');

        if (!token) {
            return res.status(401).json({ error: 'Access denied. No token provided.' });
        }

        const decoded = jwt.verify(token, JWT_SECRET);

        if (decoded.role !== 'teacher') {
            return res.status(403).json({ error: 'Access denied. Teacher privileges required.' });
        }

        req.teacher = decoded;
        next();
    } catch (error) {
        res.status(401).json({ error: 'Invalid token.' });
    }
};

module.exports = { teacherAuth, JWT_SECRET };
