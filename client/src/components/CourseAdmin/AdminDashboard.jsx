import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Container, Button } from 'react-bootstrap';
import { FiLogOut, FiCalendar, FiBook, FiUsers, FiUserPlus } from 'react-icons/fi';
import { useAuth } from '../../context/AuthContext';
import SessionManager from './SessionManager';
import CourseManager from './CourseManager';
import TeacherManager from './TeacherManager';
import StudentManager from './StudentManager';

const AdminDashboard = () => {
    const [activeTab, setActiveTab] = useState('sessions');
    const { adminAuthenticated, adminLogout } = useAuth();
    const navigate = useNavigate();

    useEffect(() => {
        if (!adminAuthenticated) {
            navigate('/course');
        }
    }, [adminAuthenticated, navigate]);

    const handleLogout = () => {
        adminLogout();
        navigate('/course');
    };

    const tabs = [
        { id: 'sessions', label: 'Sessions', icon: <FiCalendar /> },
        { id: 'courses', label: 'Courses', icon: <FiBook /> },
        { id: 'teachers', label: 'Teachers', icon: <FiUserPlus /> },
        { id: 'students', label: 'Students', icon: <FiUsers /> }
    ];

    const renderContent = () => {
        switch (activeTab) {
            case 'sessions':
                return <SessionManager />;
            case 'courses':
                return <CourseManager />;
            case 'teachers':
                return <TeacherManager />;
            case 'students':
                return <StudentManager />;
            default:
                return <SessionManager />;
        }
    };

    if (!adminAuthenticated) {
        return null;
    }

    return (
        <Container className="page-container">
            <div className="d-flex justify-content-between align-items-center mb-4 flex-wrap gap-3">
                <h1 className="page-title mb-0">Course Admin</h1>
                <Button className="btn-danger-custom" onClick={handleLogout}>
                    <FiLogOut className="me-2" />
                    Logout
                </Button>
            </div>

            {/* Tabs */}
            <div className="admin-tabs">
                {tabs.map(tab => (
                    <button
                        key={tab.id}
                        className={`admin-tab ${activeTab === tab.id ? 'active' : ''}`}
                        onClick={() => setActiveTab(tab.id)}
                    >
                        {tab.icon}
                        <span className="ms-2">{tab.label}</span>
                    </button>
                ))}
            </div>

            {/* Content */}
            <div className="card-custom">
                <div className="card-body-custom">
                    {renderContent()}
                </div>
            </div>
        </Container>
    );
};

export default AdminDashboard;
