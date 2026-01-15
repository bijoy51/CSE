import React, { useState, useEffect } from 'react';
import { Container, Row, Col } from 'react-bootstrap';
import { FiUsers, FiBook, FiCalendar, FiUserCheck } from 'react-icons/fi';
import { dashboardAPI } from '../../services/api';
import StatsCard from './StatsCard';
import SessionButton from './SessionButton';

const Dashboard = () => {
    const [stats, setStats] = useState({
        totalStudents: 0,
        totalCourses: 0,
        activeSessions: 0,
        todayPresent: 0
    });
    const [sessions, setSessions] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    useEffect(() => {
        fetchData();

        // Auto-refresh every 30 seconds
        const interval = setInterval(fetchData, 30000);
        return () => clearInterval(interval);
    }, []);

    const fetchData = async () => {
        try {
            const [statsRes, sessionsRes] = await Promise.all([
                dashboardAPI.getStats(),
                dashboardAPI.getSessions()
            ]);

            setStats(statsRes.data);
            setSessions(sessionsRes.data);
            setError(null);
        } catch (err) {
            setError('Failed to load dashboard data');
            console.error(err);
        } finally {
            setLoading(false);
        }
    };

    if (loading) {
        return (
            <Container className="page-container d-flex justify-content-center align-items-center">
                <div className="spinner-custom"></div>
            </Container>
        );
    }

    return (
        <Container className="page-container">
            <h1 className="page-title">Dashboard</h1>

            {error && (
                <div className="alert alert-danger-custom mb-4">
                    {error}
                </div>
            )}

            {/* Stats Cards */}
            <Row className="g-4 mb-5">
                <Col xs={12} sm={6} lg={3}>
                    <StatsCard
                        icon={<FiUsers />}
                        value={stats.totalStudents}
                        label="Total Students"
                    />
                </Col>
                <Col xs={12} sm={6} lg={3}>
                    <StatsCard
                        icon={<FiBook />}
                        value={stats.totalCourses}
                        label="Running Courses"
                    />
                </Col>
                <Col xs={12} sm={6} lg={3}>
                    <StatsCard
                        icon={<FiCalendar />}
                        value={stats.activeSessions}
                        label="Active Sessions"
                    />
                </Col>
                <Col xs={12} sm={6} lg={3}>
                    <StatsCard
                        icon={<FiUserCheck />}
                        value={stats.todayPresent}
                        label="Present Today"
                    />
                </Col>
            </Row>

            {/* Session Buttons */}
            <h2 className="mb-4" style={{ fontFamily: 'var(--font-heading)', fontSize: '1.5rem' }}>
                Sessions
            </h2>

            <Row className="g-3">
                {sessions.map((session) => (
                    <Col xs={6} sm={4} md={3} lg={2} key={session.id}>
                        <SessionButton session={session} />
                    </Col>
                ))}

                {sessions.length === 0 && (
                    <Col xs={12}>
                        <p className="text-muted-custom text-center">
                            No sessions available
                        </p>
                    </Col>
                )}
            </Row>
        </Container>
    );
};

export default Dashboard;
