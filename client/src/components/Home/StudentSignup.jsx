import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Container, Row, Col, Form, Button, Alert } from 'react-bootstrap';
import { FiUserPlus, FiArrowLeft } from 'react-icons/fi';
import { useAuth } from '../../context/AuthContext';
import { sessionAPI } from '../../services/api';

const StudentSignup = () => {
    const [formData, setFormData] = useState({
        roll_number: '',
        name: '',
        email: '',
        password: '',
        confirmPassword: '',
        session_id: ''
    });
    const [sessions, setSessions] = useState([]);
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);
    const [loadingSessions, setLoadingSessions] = useState(true);

    const { studentSignup, studentAuthenticated } = useAuth();
    const navigate = useNavigate();

    useEffect(() => {
        if (studentAuthenticated) {
            navigate('/student/dashboard');
        }
        fetchSessions();
    }, [studentAuthenticated, navigate]);

    const fetchSessions = async () => {
        try {
            const response = await sessionAPI.getAll();
            setSessions(response.data.filter(s => s.is_active));
        } catch (err) {
            setError('Failed to load sessions');
        } finally {
            setLoadingSessions(false);
        }
    };

    const handleChange = (e) => {
        setFormData({
            ...formData,
            [e.target.name]: e.target.value
        });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');

        // Validation
        if (formData.password !== formData.confirmPassword) {
            setError('Passwords do not match');
            return;
        }

        if (formData.password.length < 6) {
            setError('Password must be at least 6 characters');
            return;
        }

        setLoading(true);

        const result = await studentSignup({
            roll_number: formData.roll_number,
            name: formData.name,
            email: formData.email,
            password: formData.password,
            session_id: formData.session_id
        });

        if (result.success) {
            navigate('/student/dashboard');
        } else {
            setError(result.error);
        }

        setLoading(false);
    };

    return (
        <div className="auth-page">
            <Container>
                <Row className="justify-content-center">
                    <Col md={8} lg={6} xl={5}>
                        <div className="auth-card">
                            <Link to="/" className="back-link">
                                <FiArrowLeft className="me-2" />
                                Back to Home
                            </Link>

                            <div className="text-center mb-4">
                                <div className="auth-icon">
                                    <FiUserPlus size={40} />
                                </div>
                                <h2 className="auth-title">Student Signup</h2>
                                <p className="text-muted-custom">Create your account to access your dashboard</p>
                            </div>

                            {error && (
                                <Alert className="alert-danger-custom mb-4">
                                    {error}
                                </Alert>
                            )}

                            <Form onSubmit={handleSubmit}>
                                <Row className="g-3">
                                    <Col md={6}>
                                        <Form.Group>
                                            <Form.Label className="form-label-custom">Roll Number</Form.Label>
                                            <Form.Control
                                                type="text"
                                                name="roll_number"
                                                className="form-control-custom"
                                                placeholder="e.g., 2314013"
                                                value={formData.roll_number}
                                                onChange={handleChange}
                                                required
                                            />
                                        </Form.Group>
                                    </Col>
                                    <Col md={6}>
                                        <Form.Group>
                                            <Form.Label className="form-label-custom">Session</Form.Label>
                                            <Form.Select
                                                name="session_id"
                                                className="form-select-custom"
                                                value={formData.session_id}
                                                onChange={handleChange}
                                                required
                                                disabled={loadingSessions}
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
                                            <Form.Label className="form-label-custom">Full Name</Form.Label>
                                            <Form.Control
                                                type="text"
                                                name="name"
                                                className="form-control-custom"
                                                placeholder="Enter your full name"
                                                value={formData.name}
                                                onChange={handleChange}
                                                required
                                            />
                                        </Form.Group>
                                    </Col>
                                    <Col xs={12}>
                                        <Form.Group>
                                            <Form.Label className="form-label-custom">Email</Form.Label>
                                            <Form.Control
                                                type="email"
                                                name="email"
                                                className="form-control-custom"
                                                placeholder="Enter your email"
                                                value={formData.email}
                                                onChange={handleChange}
                                                required
                                            />
                                        </Form.Group>
                                    </Col>
                                    <Col md={6}>
                                        <Form.Group>
                                            <Form.Label className="form-label-custom">Password</Form.Label>
                                            <Form.Control
                                                type="password"
                                                name="password"
                                                className="form-control-custom"
                                                placeholder="Create password"
                                                value={formData.password}
                                                onChange={handleChange}
                                                required
                                            />
                                        </Form.Group>
                                    </Col>
                                    <Col md={6}>
                                        <Form.Group>
                                            <Form.Label className="form-label-custom">Confirm Password</Form.Label>
                                            <Form.Control
                                                type="password"
                                                name="confirmPassword"
                                                className="form-control-custom"
                                                placeholder="Confirm password"
                                                value={formData.confirmPassword}
                                                onChange={handleChange}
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
                                        <FiUserPlus className="me-2" />
                                    )}
                                    {loading ? 'Creating Account...' : 'Sign Up'}
                                </Button>
                            </Form>

                            <p className="text-center mt-4 mb-0 text-muted-custom">
                                Already have an account?{' '}
                                <Link to="/login" className="text-primary-custom">
                                    Login
                                </Link>
                            </p>
                        </div>
                    </Col>
                </Row>
            </Container>
        </div>
    );
};

export default StudentSignup;
