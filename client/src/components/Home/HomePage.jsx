import React from 'react';
import { Link } from 'react-router-dom';
import { Container, Row, Col, Button } from 'react-bootstrap';
import { FiUserPlus, FiLogIn, FiUsers, FiBook, FiUserCheck, FiAward } from 'react-icons/fi';

const HomePage = () => {
    return (
        <div className="home-page">
            {/* Hero Section */}
            <section className="hero-section">
                <Container>
                    <Row className="align-items-center min-vh-75">
                        <Col lg={6}>
                            <h1 className="hero-title">
                                CSE Department
                                <span className="text-accent-custom"> Management</span>
                            </h1>
                            <p className="hero-subtitle">
                                Complete department management system with face recognition attendance,
                                tutorial marks tracking, and real-time analytics.
                            </p>
                            <div className="hero-buttons">
                                <Link to="/signup">
                                    <Button className="btn-accent-custom btn-lg me-3 mb-2">
                                        <FiUserPlus className="me-2" />
                                        Sign Up
                                    </Button>
                                </Link>
                                <Link to="/login">
                                    <Button className="btn-outline-custom btn-lg mb-2">
                                        <FiLogIn className="me-2" />
                                        Login
                                    </Button>
                                </Link>
                            </div>
                        </Col>
                        <Col lg={6} className="d-none d-lg-block">
                            <div className="hero-graphic">
                                <div className="circuit-lines"></div>
                                <div className="floating-icon icon-1"><FiUsers size={40} /></div>
                                <div className="floating-icon icon-2"><FiBook size={40} /></div>
                                <div className="floating-icon icon-3"><FiUserCheck size={40} /></div>
                                <div className="floating-icon icon-4"><FiAward size={40} /></div>
                            </div>
                        </Col>
                    </Row>
                </Container>
            </section>

            {/* Features Section */}
            <section className="features-section">
                <Container>
                    <h2 className="section-title text-center mb-5">Features</h2>
                    <Row className="g-4">
                        <Col md={6} lg={3}>
                            <div className="feature-card">
                                <div className="feature-icon">
                                    <FiUserCheck />
                                </div>
                                <h4>Face Recognition</h4>
                                <p>Advanced face recognition technology for accurate attendance marking</p>
                            </div>
                        </Col>
                        <Col md={6} lg={3}>
                            <div className="feature-card">
                                <div className="feature-icon">
                                    <FiBook />
                                </div>
                                <h4>Course Management</h4>
                                <p>Manage courses, sessions, and teacher assignments efficiently</p>
                            </div>
                        </Col>
                        <Col md={6} lg={3}>
                            <div className="feature-card">
                                <div className="feature-icon">
                                    <FiAward />
                                </div>
                                <h4>Tutorial Marks</h4>
                                <p>Track and manage tutorial marks with configurable settings</p>
                            </div>
                        </Col>
                        <Col md={6} lg={3}>
                            <div className="feature-card">
                                <div className="feature-icon">
                                    <FiUsers />
                                </div>
                                <h4>Student Portal</h4>
                                <p>Students can view their attendance and marks in real-time</p>
                            </div>
                        </Col>
                    </Row>
                </Container>
            </section>

            {/* Stats Preview Section */}
            <section className="stats-preview-section">
                <Container>
                    <Row className="text-center">
                        <Col xs={6} md={3}>
                            <div className="stat-item">
                                <span className="stat-number">5</span>
                                <span className="stat-label">Sessions</span>
                            </div>
                        </Col>
                        <Col xs={6} md={3}>
                            <div className="stat-item">
                                <span className="stat-number">60+</span>
                                <span className="stat-label">Students/Session</span>
                            </div>
                        </Col>
                        <Col xs={6} md={3}>
                            <div className="stat-item">
                                <span className="stat-number">100%</span>
                                <span className="stat-label">Accurate</span>
                            </div>
                        </Col>
                        <Col xs={6} md={3}>
                            <div className="stat-item">
                                <span className="stat-number">24/7</span>
                                <span className="stat-label">Access</span>
                            </div>
                        </Col>
                    </Row>
                </Container>
            </section>
        </div>
    );
};

export default HomePage;
