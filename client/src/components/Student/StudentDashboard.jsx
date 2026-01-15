import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Container, Row, Col, Button, Table, Card } from 'react-bootstrap';
import { FiLogOut, FiUser, FiCalendar, FiBook, FiAward } from 'react-icons/fi';
import { useAuth } from '../../context/AuthContext';
import { studentAuthAPI } from '../../services/api';

const StudentDashboard = () => {
    const [dashboardData, setDashboardData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    const { studentAuthenticated, studentInfo, studentLogout } = useAuth();
    const navigate = useNavigate();

    useEffect(() => {
        if (!studentAuthenticated) {
            navigate('/login');
            return;
        }
        fetchDashboard();
    }, [studentAuthenticated, navigate]);

    const fetchDashboard = async () => {
        try {
            const response = await studentAuthAPI.getDashboard();
            setDashboardData(response.data);
        } catch (err) {
            setError('Failed to load dashboard data');
        } finally {
            setLoading(false);
        }
    };

    const handleLogout = () => {
        studentLogout();
        navigate('/');
    };

    const calculateAttendancePercentage = (present, total) => {
        if (total === 0) return 0;
        return ((present / total) * 100).toFixed(1);
    };

    const calculateTutorialTotal = (tutorials) => {
        if (!tutorials || tutorials.length === 0) return { marks: 0, max: 0 };
        const marks = tutorials.reduce((sum, t) => sum + (t.marks || 0), 0);
        const max = tutorials.reduce((sum, t) => sum + (t.max_marks || 10), 0);
        return { marks, max };
    };

    if (!studentAuthenticated) {
        return null;
    }

    if (loading) {
        return (
            <Container className="page-container d-flex justify-content-center align-items-center">
                <div className="spinner-custom"></div>
            </Container>
        );
    }

    const student = dashboardData?.student;

    return (
        <Container className="page-container">
            {/* Header */}
            <div className="d-flex justify-content-between align-items-start mb-4 flex-wrap gap-3">
                <div>
                    <h1 className="page-title mb-2">My Dashboard</h1>
                    <p className="text-muted-custom mb-0">
                        Welcome back, {student?.name}
                    </p>
                </div>
                <Button className="btn-danger-custom" onClick={handleLogout}>
                    <FiLogOut className="me-2" />
                    Logout
                </Button>
            </div>

            {error && (
                <div className="alert alert-danger-custom mb-4">{error}</div>
            )}

            {/* Student Info Card */}
            <div className="card-custom mb-4">
                <div className="card-body-custom">
                    <Row className="align-items-center">
                        <Col md={2} className="text-center mb-3 mb-md-0">
                            <div style={{
                                width: '80px',
                                height: '80px',
                                borderRadius: '50%',
                                background: 'linear-gradient(135deg, var(--primary) 0%, var(--accent) 100%)',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                margin: '0 auto'
                            }}>
                                <FiUser size={36} color="var(--secondary)" />
                            </div>
                        </Col>
                        <Col md={10}>
                            <Row>
                                <Col sm={6} md={3} className="mb-3">
                                    <small className="text-muted-custom d-block">Name</small>
                                    <strong>{student?.name}</strong>
                                </Col>
                                <Col sm={6} md={3} className="mb-3">
                                    <small className="text-muted-custom d-block">Roll Number</small>
                                    <strong style={{ fontFamily: 'var(--font-body)' }}>{student?.roll_number}</strong>
                                </Col>
                                <Col sm={6} md={3} className="mb-3">
                                    <small className="text-muted-custom d-block">Session</small>
                                    <strong>{student?.session_full_name}</strong>
                                </Col>
                                <Col sm={6} md={3} className="mb-3">
                                    <small className="text-muted-custom d-block">Year</small>
                                    <span className="badge-custom badge-primary">Year {student?.year}</span>
                                </Col>
                            </Row>
                        </Col>
                    </Row>
                </div>
            </div>

            <Row className="g-4">
                {/* Attendance Section */}
                <Col lg={6}>
                    <div className="card-custom h-100">
                        <div className="card-header-custom">
                            <h5 className="mb-0" style={{ fontFamily: 'var(--font-heading)' }}>
                                <FiCalendar className="me-2 text-primary-custom" />
                                Attendance
                            </h5>
                        </div>
                        <div className="card-body-custom p-0">
                            {dashboardData?.attendance?.length > 0 ? (
                                <Table className="table-custom mb-0">
                                    <thead>
                                        <tr>
                                            <th>Course</th>
                                            <th className="text-center">Present</th>
                                            <th className="text-center">Total</th>
                                            <th className="text-center">%</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {dashboardData.attendance.map((att, idx) => {
                                            const percentage = calculateAttendancePercentage(att.present_count, att.total_classes);
                                            return (
                                                <tr key={idx}>
                                                    <td>
                                                        <strong>{att.course_code}</strong>
                                                        <br />
                                                        <small className="text-muted-custom">{att.course_title}</small>
                                                    </td>
                                                    <td className="text-center text-success">{att.present_count}</td>
                                                    <td className="text-center">{att.total_classes}</td>
                                                    <td className="text-center">
                                                        <span style={{
                                                            color: percentage >= 75 ? 'var(--success)' :
                                                                percentage >= 50 ? 'var(--warning)' : 'var(--danger)'
                                                        }}>
                                                            {percentage}%
                                                        </span>
                                                    </td>
                                                </tr>
                                            );
                                        })}
                                    </tbody>
                                </Table>
                            ) : (
                                <div className="text-center py-5 text-muted-custom">
                                    <FiCalendar size={40} className="mb-3" style={{ opacity: 0.5 }} />
                                    <p>No attendance records yet</p>
                                </div>
                            )}
                        </div>
                    </div>
                </Col>

                {/* Tutorial Marks Section */}
                <Col lg={6}>
                    <div className="card-custom h-100">
                        <div className="card-header-custom">
                            <h5 className="mb-0" style={{ fontFamily: 'var(--font-heading)' }}>
                                <FiAward className="me-2 text-accent-custom" />
                                Tutorial Marks
                            </h5>
                        </div>
                        <div className="card-body-custom p-0">
                            {dashboardData?.tutorials?.length > 0 ? (
                                <Table className="table-custom mb-0">
                                    <thead>
                                        <tr>
                                            <th>Course</th>
                                            <th className="text-center">T1</th>
                                            <th className="text-center">T2</th>
                                            <th className="text-center">T3</th>
                                            <th className="text-center">T4</th>
                                            <th className="text-center">Total</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {dashboardData.tutorials.map((course, idx) => {
                                            const total = calculateTutorialTotal(course.tutorials);
                                            return (
                                                <tr key={idx}>
                                                    <td>
                                                        <strong>{course.course_code}</strong>
                                                    </td>
                                                    {[1, 2, 3, 4].map(num => {
                                                        const tutorial = course.tutorials.find(t => t.number === num);
                                                        return (
                                                            <td key={num} className="text-center">
                                                                {tutorial?.marks !== null && tutorial?.marks !== undefined
                                                                    ? `${tutorial.marks}/${tutorial.max_marks}`
                                                                    : '-'
                                                                }
                                                            </td>
                                                        );
                                                    })}
                                                    <td className="text-center">
                                                        <strong style={{ color: 'var(--primary)' }}>
                                                            {total.marks}/{total.max}
                                                        </strong>
                                                    </td>
                                                </tr>
                                            );
                                        })}
                                    </tbody>
                                </Table>
                            ) : (
                                <div className="text-center py-5 text-muted-custom">
                                    <FiAward size={40} className="mb-3" style={{ opacity: 0.5 }} />
                                    <p>No tutorial marks yet</p>
                                </div>
                            )}
                        </div>
                    </div>
                </Col>
            </Row>

            {/* Courses Section */}
            <div className="card-custom mt-4">
                <div className="card-header-custom">
                    <h5 className="mb-0" style={{ fontFamily: 'var(--font-heading)' }}>
                        <FiBook className="me-2 text-primary-custom" />
                        My Courses ({student?.session_name})
                    </h5>
                </div>
                <div className="card-body-custom">
                    {dashboardData?.courses?.length > 0 ? (
                        <Row className="g-3">
                            {dashboardData.courses.map(course => (
                                <Col sm={6} md={4} lg={3} key={course.id}>
                                    <div style={{
                                        background: 'var(--surface-light)',
                                        borderRadius: 'var(--radius-md)',
                                        padding: '1rem',
                                        border: '1px solid var(--border)'
                                    }}>
                                        <h6 style={{ fontFamily: 'var(--font-heading)', color: 'var(--primary)', marginBottom: '0.5rem' }}>
                                            {course.course_code}
                                        </h6>
                                        <p className="mb-1" style={{ fontSize: '0.9rem' }}>{course.course_title}</p>
                                        <small className="text-muted-custom">
                                            Year {course.year}
                                            {course.teacher_name && ` • ${course.teacher_name}`}
                                        </small>
                                    </div>
                                </Col>
                            ))}
                        </Row>
                    ) : (
                        <div className="text-center py-4 text-muted-custom">
                            No courses assigned yet
                        </div>
                    )}
                </div>
            </div>
        </Container>
    );
};

export default StudentDashboard;
