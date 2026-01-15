import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Container, Row, Col, Form, Button, Alert } from 'react-bootstrap';
import { FiLogIn, FiArrowLeft } from 'react-icons/fi';
import { useAuth } from '../../context/AuthContext';

const StudentLogin = () => {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);

    const { studentLogin, studentAuthenticated } = useAuth();
    const navigate = useNavigate();

    useEffect(() => {
        if (studentAuthenticated) {
            navigate('/student/dashboard');
        }
    }, [studentAuthenticated, navigate]);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        setLoading(true);

        const result = await studentLogin(email, password);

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
                    <Col md={6} lg={5} xl={4}>
                        <div className="auth-card">
                            <Link to="/" className="back-link">
                                <FiArrowLeft className="me-2" />
                                Back to Home
                            </Link>

                            <div className="text-center mb-4">
                                <div className="auth-icon">
                                    <FiLogIn size={40} />
                                </div>
                                <h2 className="auth-title">Student Login</h2>
                                <p className="text-muted-custom">Login to access your dashboard</p>
                            </div>

                            {error && (
                                <Alert className="alert-danger-custom mb-4">
                                    {error}
                                </Alert>
                            )}

                            <Form onSubmit={handleSubmit}>
                                <Form.Group className="mb-3">
                                    <Form.Label className="form-label-custom">Email</Form.Label>
                                    <Form.Control
                                        type="email"
                                        className="form-control-custom"
                                        placeholder="Enter your email"
                                        value={email}
                                        onChange={(e) => setEmail(e.target.value)}
                                        required
                                    />
                                </Form.Group>

                                <Form.Group className="mb-4">
                                    <Form.Label className="form-label-custom">Password</Form.Label>
                                    <Form.Control
                                        type="password"
                                        className="form-control-custom"
                                        placeholder="Enter your password"
                                        value={password}
                                        onChange={(e) => setPassword(e.target.value)}
                                        required
                                    />
                                </Form.Group>

                                <Button
                                    type="submit"
                                    className="btn-primary-custom w-100"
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

                            <p className="text-center mt-4 mb-0 text-muted-custom">
                                Don't have an account?{' '}
                                <Link to="/signup" className="text-primary-custom">
                                    Sign Up
                                </Link>
                            </p>
                        </div>
                    </Col>
                </Row>
            </Container>
        </div>
    );
};

export default StudentLogin;
