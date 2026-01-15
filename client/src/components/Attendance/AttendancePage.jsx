import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Container, Row, Col, Button, Table, Alert, Badge, Form } from 'react-bootstrap';
import { FiLogOut, FiCamera, FiCheck, FiX, FiRefreshCw } from 'react-icons/fi';
import { useAuth } from '../../context/AuthContext';
import { attendanceAPI, studentAPI, courseAPI } from '../../services/api';
import CameraCapture from './CameraCapture';

const AttendancePage = () => {
    const [course, setCourse] = useState(null);
    const [students, setStudents] = useState([]);
    const [attendanceData, setAttendanceData] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');

    const [showCamera, setShowCamera] = useState(false);
    const [faceDescriptors, setFaceDescriptors] = useState([]);

    const { teacherAuthenticated, teacherInfo, teacherLogout } = useAuth();
    const navigate = useNavigate();

    const today = new Date().toISOString().split('T')[0];

    useEffect(() => {
        if (!teacherAuthenticated) {
            navigate('/attendance');
            return;
        }

        const courseData = sessionStorage.getItem('attendanceCourse');
        if (!courseData) {
            navigate('/attendance');
            return;
        }

        const { courseId, sessionId } = JSON.parse(courseData);
        fetchData(courseId, sessionId);
    }, [teacherAuthenticated, navigate]);

    const fetchData = async (courseId, sessionId) => {
        try {
            const [courseRes, attendanceRes, facesRes] = await Promise.all([
                courseAPI.get(courseId),
                attendanceAPI.get(courseId, today),
                studentAPI.getFaces(sessionId)
            ]);

            setCourse(courseRes.data);
            setStudents(attendanceRes.data.students);
            setAttendanceData(attendanceRes.data.students);
            setFaceDescriptors(facesRes.data);
        } catch (err) {
            setError('Failed to load attendance data');
        } finally {
            setLoading(false);
        }
    };

    const handleLogout = () => {
        teacherLogout();
        sessionStorage.removeItem('attendanceCourse');
        navigate('/attendance');
    };

    const handleFaceMatch = async (matchedStudent, confidence) => {
        if (!matchedStudent) {
            setError('No matching face found');
            return;
        }

        try {
            await attendanceAPI.mark({
                student_id: matchedStudent.id,
                course_id: course.id,
                status: 'Present',
                match_confidence: confidence,
                manual_override: false
            });

            setSuccess(`Marked ${matchedStudent.name} as Present (${(confidence * 100).toFixed(1)}% match)`);

            // Update local state
            setAttendanceData(prev => prev.map(s =>
                s.id === matchedStudent.id
                    ? { ...s, attendance: { status: 'Present', match_confidence: confidence } }
                    : s
            ));
        } catch (err) {
            setError(err.response?.data?.error || 'Failed to mark attendance');
        }
    };

    const handleManualMark = async (studentId, status) => {
        try {
            await attendanceAPI.mark({
                student_id: studentId,
                course_id: course.id,
                status,
                manual_override: true
            });

            setSuccess(`Manually marked as ${status}`);

            // Update local state
            setAttendanceData(prev => prev.map(s =>
                s.id === studentId
                    ? { ...s, attendance: { status, manual_override: true } }
                    : s
            ));
        } catch (err) {
            setError(err.response?.data?.error || 'Failed to mark attendance');
        }
    };

    const refreshData = () => {
        const courseData = JSON.parse(sessionStorage.getItem('attendanceCourse'));
        if (courseData) {
            setLoading(true);
            fetchData(courseData.courseId, courseData.sessionId);
        }
    };

    const getSummary = () => {
        const marked = attendanceData.filter(s => s.attendance);
        const present = marked.filter(s => s.attendance?.status === 'Present').length;
        const absent = marked.filter(s => s.attendance?.status === 'Absent').length;
        const unmarked = attendanceData.length - marked.length;

        return { present, absent, unmarked, total: attendanceData.length };
    };

    if (!teacherAuthenticated) {
        return null;
    }

    if (loading) {
        return (
            <Container className="page-container d-flex justify-content-center align-items-center">
                <div className="spinner-custom"></div>
            </Container>
        );
    }

    const summary = getSummary();

    return (
        <Container className="page-container">
            {/* Header */}
            <div className="d-flex justify-content-between align-items-start mb-4 flex-wrap gap-3">
                <div>
                    <h1 className="page-title mb-2">Attendance</h1>
                    <p className="text-muted-custom mb-1">
                        {course?.course_code} - {course?.course_title}
                    </p>
                    <p className="text-muted-custom mb-0">
                        Date: {new Date(today).toLocaleDateString('en-US', {
                            weekday: 'long',
                            year: 'numeric',
                            month: 'long',
                            day: 'numeric'
                        })}
                    </p>
                </div>
                <div className="d-flex gap-2">
                    <Button className="btn-outline-custom" onClick={refreshData}>
                        <FiRefreshCw className="me-2" />
                        Refresh
                    </Button>
                    <Button className="btn-danger-custom" onClick={handleLogout}>
                        <FiLogOut className="me-2" />
                        Logout
                    </Button>
                </div>
            </div>

            {error && <Alert className="alert-danger-custom mb-3" onClose={() => setError('')} dismissible>{error}</Alert>}
            {success && <Alert className="alert-success-custom mb-3" onClose={() => setSuccess('')} dismissible>{success}</Alert>}

            {/* Summary Cards */}
            <Row className="g-3 mb-4">
                <Col xs={6} md={3}>
                    <div className="stats-card" style={{ padding: '1rem' }}>
                        <div className="stats-value" style={{ fontSize: '1.75rem', color: 'var(--success)' }}>
                            {summary.present}
                        </div>
                        <div className="stats-label">Present</div>
                    </div>
                </Col>
                <Col xs={6} md={3}>
                    <div className="stats-card" style={{ padding: '1rem' }}>
                        <div className="stats-value" style={{ fontSize: '1.75rem', color: 'var(--danger)' }}>
                            {summary.absent}
                        </div>
                        <div className="stats-label">Absent</div>
                    </div>
                </Col>
                <Col xs={6} md={3}>
                    <div className="stats-card" style={{ padding: '1rem' }}>
                        <div className="stats-value" style={{ fontSize: '1.75rem', color: 'var(--warning)' }}>
                            {summary.unmarked}
                        </div>
                        <div className="stats-label">Unmarked</div>
                    </div>
                </Col>
                <Col xs={6} md={3}>
                    <div className="stats-card" style={{ padding: '1rem' }}>
                        <div className="stats-value" style={{ fontSize: '1.75rem' }}>
                            {summary.total}
                        </div>
                        <div className="stats-label">Total</div>
                    </div>
                </Col>
            </Row>

            {/* Camera Section */}
            <div className="card-custom mb-4">
                <div className="card-body-custom">
                    {!showCamera ? (
                        <div className="text-center py-4">
                            <Button className="btn-accent-custom btn-lg" onClick={() => setShowCamera(true)}>
                                <FiCamera className="me-2" size={24} />
                                Start Camera
                            </Button>
                            <p className="text-muted-custom mt-3 mb-0">
                                Click to open camera for face recognition attendance
                            </p>
                        </div>
                    ) : (
                        <CameraCapture
                            faceDescriptors={faceDescriptors}
                            onMatch={handleFaceMatch}
                            onClose={() => setShowCamera(false)}
                        />
                    )}
                </div>
            </div>

            {/* Students Table */}
            <div className="card-custom">
                <div className="card-header-custom d-flex justify-content-between align-items-center">
                    <h5 className="mb-0" style={{ fontFamily: 'var(--font-heading)' }}>Student List</h5>
                    <span className="text-muted-custom">
                        Teacher: {teacherInfo?.name}
                    </span>
                </div>
                <div className="card-body-custom p-0">
                    <Table className="table-custom mb-0">
                        <thead>
                            <tr>
                                <th>Roll</th>
                                <th>Name</th>
                                <th>Year</th>
                                <th>Status</th>
                                <th>Confidence</th>
                                <th>Manual Override</th>
                            </tr>
                        </thead>
                        <tbody>
                            {attendanceData.map(student => (
                                <tr key={student.id}>
                                    <td style={{ fontFamily: 'var(--font-body)' }}>{student.roll_number}</td>
                                    <td>{student.name}</td>
                                    <td>
                                        <span className="badge-custom badge-primary">Y{student.year}</span>
                                    </td>
                                    <td>
                                        {student.attendance ? (
                                            <span className={`badge-custom ${student.attendance.status === 'Present' ? 'badge-success' : 'badge-danger'}`}>
                                                {student.attendance.status === 'Present' ? <FiCheck className="me-1" /> : <FiX className="me-1" />}
                                                {student.attendance.status}
                                            </span>
                                        ) : (
                                            <span className="badge-custom badge-warning">Unmarked</span>
                                        )}
                                    </td>
                                    <td>
                                        {student.attendance?.match_confidence ? (
                                            <span style={{ color: student.attendance.match_confidence >= 0.6 ? 'var(--success)' : 'var(--warning)' }}>
                                                {(student.attendance.match_confidence * 100).toFixed(1)}%
                                            </span>
                                        ) : (
                                            <span className="text-muted-custom">-</span>
                                        )}
                                    </td>
                                    <td>
                                        <div className="d-flex gap-2">
                                            <Button
                                                size="sm"
                                                variant="outline-success"
                                                style={{ borderColor: 'var(--success)', color: 'var(--success)' }}
                                                onClick={() => handleManualMark(student.id, 'Present')}
                                                disabled={student.attendance?.status === 'Present'}
                                            >
                                                <FiCheck />
                                            </Button>
                                            <Button
                                                size="sm"
                                                variant="outline-danger"
                                                style={{ borderColor: 'var(--danger)', color: 'var(--danger)' }}
                                                onClick={() => handleManualMark(student.id, 'Absent')}
                                                disabled={student.attendance?.status === 'Absent'}
                                            >
                                                <FiX />
                                            </Button>
                                        </div>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </Table>
                </div>
            </div>
        </Container>
    );
};

export default AttendancePage;
