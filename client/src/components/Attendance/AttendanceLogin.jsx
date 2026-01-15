import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Form, Button, Alert, Row, Col } from 'react-bootstrap';
import { FiUserCheck, FiLogIn } from 'react-icons/fi';
import { useAuth } from '../../context/AuthContext';
import { sessionAPI, courseAPI } from '../../services/api';

const AttendanceLogin = () => {
    const [sessions, setSessions] = useState([]);
    const [courses, setCourses] = useState([]);
    const [selectedSession, setSelectedSession] = useState('');
    const [selectedCourse, setSelectedCourse] = useState('');
    const [userId, setUserId] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);
    const [loadingData, setLoadingData] = useState(true);

    const { teacherLogin } = useAuth();
    const navigate = useNavigate();

    useEffect(() => {
        fetchSessions();
    }, []);

    useEffect(() => {
        if (selectedSession) {
            fetchCourses(selectedSession);
        } else {
            setCourses([]);
            setSelectedCourse('');
        }
    }, [selectedSession]);

    const fetchSessions = async () => {
        try {
            const response = await sessionAPI.getAll();
            setSessions(response.data.filter(s => s.is_active));
        } catch (err) {
            setError('Failed to load sessions');
        } finally {
            setLoadingData(false);
        }
    };

    const fetchCourses = async (sessionId) => {
        try {
            const response = await courseAPI.getBySession(sessionId);
            setCourses(response.data);
        } catch (err) {
            setError('Failed to load courses');
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');

        if (!selectedSession || !selectedCourse) {
            setError('Please select session and course');
            return;
        }

        setLoading(true);

        const result = await teacherLogin(userId, password, selectedCourse);

        if (result.success) {
            // Store selected course info for the attendance page
            sessionStorage.setItem('attendanceCourse', JSON.stringify({
                courseId: selectedCourse,
                sessionId: selectedSession,
                courseName: courses.find(c => c.id === parseInt(selectedCourse))?.course_title
            }));
            navigate('/attendance/mark');
        } else {
            setError(result.error);
        }

        setLoading(false);
    };

    if (loadingData) {
        return (
            <div className="login-container">
                <div className="spinner-custom"></div>
            </div>
        );
    }

    return (
        <div className="login-container">
            <div className="login-card" style={{ maxWidth: '500px' }}>
                <div className="text-center mb-4">
                    <div style={{
                        width: '80px',
                        height: '80px',
                        borderRadius: '50%',
                        background: 'linear-gradient(135deg, var(--accent) 0%, var(--primary) 100%)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        margin: '0 auto 1.5rem',
                        boxShadow: 'var(--shadow-glow-accent)'
                    }}>
                        <FiUserCheck size={36} color="var(--secondary)" />
                    </div>
                    <h2 className="login-title">Attendance</h2>
                    <p className="text-muted-custom">Login to mark attendance</p>
                </div>

                {error && (
                    <Alert className="alert-danger-custom mb-4">
                        {error}
                    </Alert>
                )}

                <Form onSubmit={handleSubmit}>
                    <Row className="g-3">
                        <Col xs={12}>
                            <Form.Group>
                                <Form.Label className="form-label-custom">Session</Form.Label>
                                <Form.Select
                                    className="form-select-custom"
                                    value={selectedSession}
                                    onChange={(e) => setSelectedSession(e.target.value)}
                                    required
                                >
                                    <option value="">Select Session</option>
                                    {sessions.map(s => (
                                        <option key={s.id} value={s.id}>{s.full_name}</option>
                                    ))}
                                </Form.Select>
                            </Form.Group>
                        </Col>

                        <Col xs={12}>
                            <Form.Group>
                                <Form.Label className="form-label-custom">Course</Form.Label>
                                <Form.Select
                                    className="form-select-custom"
                                    value={selectedCourse}
                                    onChange={(e) => setSelectedCourse(e.target.value)}
                                    required
                                    disabled={!selectedSession}
                                >
                                    <option value="">Select Course</option>
                                    {courses.map(c => (
                                        <option key={c.id} value={c.id}>
                                            {c.course_code} - {c.course_title}
                                        </option>
                                    ))}
                                </Form.Select>
                            </Form.Group>
                        </Col>

                        <Col md={6}>
                            <Form.Group>
                                <Form.Label className="form-label-custom">User ID</Form.Label>
                                <Form.Control
                                    type="text"
                                    className="form-control-custom"
                                    placeholder="Enter your user ID"
                                    value={userId}
                                    onChange={(e) => setUserId(e.target.value)}
                                    required
                                />
                            </Form.Group>
                        </Col>

                        <Col md={6}>
                            <Form.Group>
                                <Form.Label className="form-label-custom">Password</Form.Label>
                                <Form.Control
                                    type="password"
                                    className="form-control-custom"
                                    placeholder="Enter password"
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    required
                                />
                            </Form.Group>
                        </Col>
                    </Row>

                    <Button
                        type="submit"
                        className="btn-accent-custom w-100 mt-4"
                        disabled={loading}
                    >
                        {loading ? (
                            <span className="spinner-border spinner-border-sm me-2" />
                        ) : (
                            <FiLogIn className="me-2" />
                        )}
                        {loading ? 'Logging in...' : 'Login'}
                    </Button>
                </Form>
            </div>
        </div>
    );
};

export default AttendanceLogin;
