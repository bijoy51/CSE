import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Form, Button, Alert } from 'react-bootstrap';
import { FiLock, FiLogIn } from 'react-icons/fi';
import { useAuth } from '../../context/AuthContext';

const AdminLogin = () => {
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);

    const { adminAuthenticated, adminLogin } = useAuth();
    const navigate = useNavigate();

    useEffect(() => {
        if (adminAuthenticated) {
            navigate('/course/dashboard');
        }
    }, [adminAuthenticated, navigate]);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        setLoading(true);

        const result = await adminLogin(password);

        if (result.success) {
            navigate('/course/dashboard');
        } else {
            setError(result.error);
        }

        setLoading(false);
    };

    return (
        <div className="login-container">
            <div className="login-card">
                <div className="text-center mb-4">
                    <div style={{
                        width: '80px',
                        height: '80px',
                        borderRadius: '50%',
                        background: 'linear-gradient(135deg, var(--primary) 0%, var(--accent) 100%)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        margin: '0 auto 1.5rem',
                        boxShadow: 'var(--shadow-glow)'
                    }}>
                        <FiLock size={36} color="var(--secondary)" />
                    </div>
                    <h2 className="login-title">Course Admin</h2>
                    <p className="text-muted-custom">Enter password to access admin panel</p>
                </div>

                {error && (
                    <Alert className="alert-danger-custom mb-4">
                        {error}
                    </Alert>
                )}

                <Form onSubmit={handleSubmit}>
                    <Form.Group className="mb-4">
                        <Form.Label className="form-label-custom">Password</Form.Label>
                        <Form.Control
                            type="password"
                            className="form-control-custom"
                            placeholder="Enter admin password"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            required
                            autoFocus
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
            </div>
        </div>
    );
};

export default AdminLogin;
