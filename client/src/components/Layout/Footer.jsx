import React from 'react';
import { Container } from 'react-bootstrap';

const Footer = () => {
    const currentYear = new Date().getFullYear();

    return (
        <footer className="footer-custom">
            <Container>
                <p>
                    CSE Department Management System | {currentYear}
                </p>
            </Container>
        </footer>
    );
};

export default Footer;
