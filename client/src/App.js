import React from 'react';
import { Routes, Route } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import Navbar from './components/Layout/Navbar';
import Footer from './components/Layout/Footer';

// Home & Auth Pages
import HomePage from './components/Home/HomePage';
import StudentSignup from './components/Home/StudentSignup';
import StudentLogin from './components/Home/StudentLogin';

// Student Dashboard
import StudentDashboard from './components/Student/StudentDashboard';

// Session Details (Public)
import SessionDetails from './components/Session/SessionDetails';

// Course Admin
import AdminLogin from './components/CourseAdmin/AdminLogin';
import AdminDashboard from './components/CourseAdmin/AdminDashboard';

// Attendance
import AttendanceLogin from './components/Attendance/AttendanceLogin';
import AttendancePage from './components/Attendance/AttendancePage';

// Tutorials
import TutorialsLogin from './components/Tutorials/TutorialsLogin';
import MarksEntry from './components/Tutorials/MarksEntry';

function App() {
    return (
        <AuthProvider>
            <div className="d-flex flex-column min-vh-100">
                <Navbar />
                <main className="flex-grow-1">
                    <Routes>
                        {/* Home Page */}
                        <Route path="/" element={<HomePage />} />

                        {/* Student Auth Routes */}
                        <Route path="/signup" element={<StudentSignup />} />
                        <Route path="/login" element={<StudentLogin />} />

                        {/* Student Dashboard */}
                        <Route path="/student/dashboard" element={<StudentDashboard />} />

                        {/* Session Details (Public) */}
                        <Route path="/session/:id" element={<SessionDetails />} />

                        {/* Course Admin Routes */}
                        <Route path="/course" element={<AdminLogin />} />
                        <Route path="/course/dashboard" element={<AdminDashboard />} />

                        {/* Attendance Routes */}
                        <Route path="/attendance" element={<AttendanceLogin />} />
                        <Route path="/attendance/mark" element={<AttendancePage />} />

                        {/* Tutorials Routes */}
                        <Route path="/tutorials" element={<TutorialsLogin />} />
                        <Route path="/tutorials/marks" element={<MarksEntry />} />
                    </Routes>
                </main>
                <Footer />
            </div>
        </AuthProvider>
    );
}

export default App;
