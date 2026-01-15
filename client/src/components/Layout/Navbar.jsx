import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Container, Nav, Navbar as BsNavbar, Button } from 'react-bootstrap';
import { FiHome, FiBook, FiUserCheck, FiEdit3, FiLogIn, FiUserPlus, FiUser } from 'react-icons/fi';
import { useAuth } from '../../context/AuthContext';

const Navbar = () => {
    const location = useLocation();
    const { studentAuthenticated, studentInfo } = useAuth();

    const isActive = (path) => {
        if (path === '/') {
            return location.pathname === '/';
        }
        return location.pathname.startsWith(path);
    };

    // Hide navbar on auth pages
    const hideNavLinks = ['/login', '/signup'].includes(location.pathname);

    return (
        <BsNavbar expand="lg" className="navbar-custom">
            <Container>
                <BsNavbar.Brand as={Link} to="/" className="navbar-brand-custom">
                    CSE DEPT
                </BsNavbar.Brand>

                <BsNavbar.Toggle aria-controls="navbar-nav" style={{ borderColor: 'var(--border)' }}>
                    <span style={{ color: 'var(--text)' }}>&#9776;</span>
                </BsNavbar.Toggle>

                <BsNavbar.Collapse id="navbar-nav">
                    <Nav className="ms-auto align-items-center">
                        {!hideNavLinks && (
                            <>
                                <Nav.Link
                                    as={Link}
                                    to="/"
                                    className={`nav-link-custom ${location.pathname === '/' ? 'active' : ''}`}
                                >
                                    <FiHome className="me-2" />
                                    Home
                                </Nav.Link>

                                <Nav.Link
                                    as={Link}
                                    to="/course"
                                    className={`nav-link-custom ${isActive('/course') ? 'active' : ''}`}
                                >
                                    <FiBook className="me-2" />
                                    Course
                                </Nav.Link>

                                <Nav.Link
                                    as={Link}
                                    to="/attendance"
                                    className={`nav-link-custom ${isActive('/attendance') ? 'active' : ''}`}
                                >
                                    <FiUserCheck className="me-2" />
                                    Attendance
                                </Nav.Link>

                                <Nav.Link
                                    as={Link}
                                    to="/tutorials"
                                    className={`nav-link-custom ${isActive('/tutorials') ? 'active' : ''}`}
                                >
                                    <FiEdit3 className="me-2" />
                                    Tutorials
                                </Nav.Link>

                                {/* Auth Buttons */}
                                <div className="d-flex align-items-center ms-lg-3 mt-3 mt-lg-0 gap-2">
                                    {studentAuthenticated ? (
                                        <Link to="/student/dashboard">
                                            <Button className="btn-primary-custom" size="sm">
                                                <FiUser className="me-2" />
                                                {studentInfo?.name?.split(' ')[0] || 'Dashboard'}
                                            </Button>
                                        </Link>
                                    ) : (
                                        <>
                                            <Link to="/login">
                                                <Button className="btn-outline-custom" size="sm">
                                                    <FiLogIn className="me-2" />
                                                    Login
                                                </Button>
                                            </Link>
                                            <Link to="/signup">
                                                <Button className="btn-accent-custom" size="sm">
                                                    <FiUserPlus className="me-2" />
                                                    Sign Up
                                                </Button>
                                            </Link>
                                        </>
                                    )}
                                </div>
                            </>
                        )}
                    </Nav>
                </BsNavbar.Collapse>
            </Container>
        </BsNavbar>
    );
};

export default Navbar;
