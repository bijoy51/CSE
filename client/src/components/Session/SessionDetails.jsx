import React, { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { Container, Table, Form, InputGroup, Button } from 'react-bootstrap';
import { FiSearch, FiDownload } from 'react-icons/fi';
import { sessionAPI } from '../../services/api';

const SessionDetails = () => {
    const { id } = useParams();
    const [sessionData, setSessionData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [searchTerm, setSearchTerm] = useState('');
    const [filterYear, setFilterYear] = useState('all');

    useEffect(() => {
        fetchSessionDetails();
    }, [id]);

    const fetchSessionDetails = async () => {
        try {
            const response = await sessionAPI.getDetails(id);
            setSessionData(response.data);
            setError(null);
        } catch (err) {
            setError('Failed to load session details');
            console.error(err);
        } finally {
            setLoading(false);
        }
    };

    const getAttendanceCount = (student, courseId) => {
        const attendance = student.attendance.find(a => a.course_id === courseId);
        if (!attendance) return '-';
        return `${attendance.present_count}/${attendance.total_count}`;
    };

    const getTutorialMarks = (student, courseId) => {
        const tutorials = student.tutorials.filter(t => t.course_id === courseId);
        if (tutorials.length === 0) return '-';

        return tutorials
            .sort((a, b) => a.tutorial_number - b.tutorial_number)
            .map(t => t.marks !== null ? `${t.marks}/${t.max_marks}` : '-')
            .join(', ');
    };

    const filteredStudents = sessionData?.students.filter(student => {
        const matchesSearch =
            student.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
            student.roll_number.toLowerCase().includes(searchTerm.toLowerCase());

        const matchesYear = filterYear === 'all' || student.year === parseInt(filterYear);

        return matchesSearch && matchesYear;
    }) || [];

    const exportToCSV = () => {
        if (!sessionData) return;

        const headers = ['Roll Number', 'Name', 'Year'];
        sessionData.courses.forEach(course => {
            headers.push(`${course.course_code} - Attendance`);
            headers.push(`${course.course_code} - Tutorials`);
        });

        const rows = filteredStudents.map(student => {
            const row = [student.roll_number, student.name, student.year];
            sessionData.courses.forEach(course => {
                row.push(getAttendanceCount(student, course.id));
                row.push(getTutorialMarks(student, course.id));
            });
            return row;
        });

        const csvContent = [
            headers.join(','),
            ...rows.map(row => row.map(cell => `"${cell}"`).join(','))
        ].join('\n');

        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        const link = document.createElement('a');
        link.href = URL.createObjectURL(blob);
        link.download = `session_${sessionData.session.name}_report.csv`;
        link.click();
    };

    if (loading) {
        return (
            <Container className="page-container d-flex justify-content-center align-items-center">
                <div className="spinner-custom"></div>
            </Container>
        );
    }

    if (error || !sessionData) {
        return (
            <Container className="page-container">
                <div className="alert alert-danger-custom">
                    {error || 'Session not found'}
                </div>
            </Container>
        );
    }

    return (
        <Container fluid className="page-container">
            <div className="d-flex justify-content-between align-items-start mb-4 flex-wrap gap-3">
                <div>
                    <h1 className="page-title mb-2">Session {sessionData.session.full_name}</h1>
                    <p className="text-muted-custom">
                        {sessionData.students.length} students | {sessionData.courses.length} courses
                    </p>
                </div>
                <Button className="btn-primary-custom" onClick={exportToCSV}>
                    <FiDownload className="me-2" />
                    Export CSV
                </Button>
            </div>

            {/* Filters */}
            <div className="card-custom mb-4">
                <div className="card-body-custom">
                    <div className="row g-3">
                        <div className="col-md-6">
                            <InputGroup>
                                <InputGroup.Text style={{
                                    background: 'var(--surface)',
                                    border: '2px solid var(--border)',
                                    borderRight: 'none',
                                    color: 'var(--text-muted)'
                                }}>
                                    <FiSearch />
                                </InputGroup.Text>
                                <Form.Control
                                    className="form-control-custom"
                                    placeholder="Search by name or roll number..."
                                    value={searchTerm}
                                    onChange={(e) => setSearchTerm(e.target.value)}
                                    style={{ borderLeft: 'none' }}
                                />
                            </InputGroup>
                        </div>
                        <div className="col-md-3">
                            <Form.Select
                                className="form-select-custom"
                                value={filterYear}
                                onChange={(e) => setFilterYear(e.target.value)}
                            >
                                <option value="all">All Years</option>
                                <option value="1">1st Year</option>
                                <option value="2">2nd Year</option>
                                <option value="3">3rd Year</option>
                                <option value="4">4th Year</option>
                            </Form.Select>
                        </div>
                    </div>
                </div>
            </div>

            {/* Students Table */}
            <div className="table-responsive">
                <Table className="table-custom">
                    <thead>
                        <tr>
                            <th>Roll Number</th>
                            <th>Name</th>
                            <th>Year</th>
                            {sessionData.courses.map(course => (
                                <React.Fragment key={course.id}>
                                    <th title={course.course_title}>
                                        {course.course_code}
                                        <br />
                                        <small style={{ fontWeight: 'normal', fontSize: '0.7rem' }}>
                                            Attendance
                                        </small>
                                    </th>
                                    <th title={course.course_title}>
                                        {course.course_code}
                                        <br />
                                        <small style={{ fontWeight: 'normal', fontSize: '0.7rem' }}>
                                            Tutorials
                                        </small>
                                    </th>
                                </React.Fragment>
                            ))}
                        </tr>
                    </thead>
                    <tbody>
                        {filteredStudents.map(student => (
                            <tr key={student.id}>
                                <td style={{ fontFamily: 'var(--font-body)' }}>
                                    {student.roll_number}
                                </td>
                                <td>{student.name}</td>
                                <td>
                                    <span className="badge-custom badge-primary">
                                        Year {student.year}
                                    </span>
                                </td>
                                {sessionData.courses.map(course => (
                                    <React.Fragment key={course.id}>
                                        <td style={{ textAlign: 'center' }}>
                                            {getAttendanceCount(student, course.id)}
                                        </td>
                                        <td style={{ textAlign: 'center', fontSize: '0.85rem' }}>
                                            {getTutorialMarks(student, course.id)}
                                        </td>
                                    </React.Fragment>
                                ))}
                            </tr>
                        ))}
                        {filteredStudents.length === 0 && (
                            <tr>
                                <td colSpan={3 + sessionData.courses.length * 2} className="text-center py-4">
                                    <span className="text-muted-custom">No students found</span>
                                </td>
                            </tr>
                        )}
                    </tbody>
                </Table>
            </div>
        </Container>
    );
};

export default SessionDetails;
