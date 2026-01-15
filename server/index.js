const express = require('express');
const cors = require('cors');
const path = require('path');

// Initialize database
const db = require('./config/database');

// Import routes
const dashboardRoutes = require('./routes/dashboard');
const adminRoutes = require('./routes/admin');
const sessionRoutes = require('./routes/sessions');
const courseRoutes = require('./routes/courses');
const teacherRoutes = require('./routes/teachers');
const studentRoutes = require('./routes/students');
const studentAuthRoutes = require('./routes/studentAuth');
const attendanceRoutes = require('./routes/attendance');
const tutorialRoutes = require('./routes/tutorials');

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

// Serve uploaded files
app.use('/uploads', express.static(path.join(__dirname, '../uploads')));

// API Routes
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/sessions', sessionRoutes);
app.use('/api/courses', courseRoutes);
app.use('/api/teachers', teacherRoutes);
app.use('/api/students', studentRoutes);
app.use('/api/student-auth', studentAuthRoutes);
app.use('/api/attendance', attendanceRoutes);
app.use('/api/tutorials', tutorialRoutes);

// Health check endpoint
app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', message: 'CSE Department Management API is running' });
});

// Error handling middleware
app.use((err, req, res, next) => {
    console.error(err.stack);
    res.status(500).json({ error: 'Something went wrong!', message: err.message });
});

// Start server
app.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
    console.log(`API available at http://localhost:${PORT}/api`);
});
