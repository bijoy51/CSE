import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Container, Row, Col, Button, Table, Alert, Form, Modal } from 'react-bootstrap';
import { FiLogOut, FiSave, FiSettings } from 'react-icons/fi';
import { useAuth } from '../../context/AuthContext';
import { tutorialAPI, courseAPI } from '../../services/api';

const MarksEntry = () => {
    const [course, setCourse] = useState(null);
    const [students, setStudents] = useState([]);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');

    const [maxMarks, setMaxMarks] = useState({ 1: 10, 2: 10, 3: 10, 4: 10 });
    const [showMaxMarksModal, setShowMaxMarksModal] = useState(false);
    const [pendingChanges, setPendingChanges] = useState({});

    const { teacherAuthenticated, teacherInfo, teacherLogout } = useAuth();
    const navigate = useNavigate();

    useEffect(() => {
        if (!teacherAuthenticated) {
            navigate('/tutorials');
            return;
        }

        const courseData = sessionStorage.getItem('tutorialsCourse');
        if (!courseData) {
            navigate('/tutorials');
            return;
        }

        const { courseId } = JSON.parse(courseData);
        fetchData(courseId);
    }, [teacherAuthenticated, navigate]);

    const fetchData = async (courseId) => {
        try {
            const [courseRes, tutorialsRes] = await Promise.all([
                courseAPI.get(courseId),
                tutorialAPI.get(courseId)
            ]);

            setCourse(courseRes.data);
            setStudents(tutorialsRes.data.students);

            // Extract max marks from existing data
            if (tutorialsRes.data.students.length > 0) {
                const firstStudent = tutorialsRes.data.students[0];
                setMaxMarks({
                    1: firstStudent.tutorials[1]?.max_marks || 10,
                    2: firstStudent.tutorials[2]?.max_marks || 10,
                    3: firstStudent.tutorials[3]?.max_marks || 10,
                    4: firstStudent.tutorials[4]?.max_marks || 10
                });
            }
        } catch (err) {
            setError('Failed to load tutorial data');
        } finally {
            setLoading(false);
        }
    };

    const handleLogout = () => {
        teacherLogout();
        sessionStorage.removeItem('tutorialsCourse');
        navigate('/tutorials');
    };

    const handleMarksChange = (studentId, tutorialNumber, value) => {
        const numValue = value === '' ? null : parseFloat(value);

        // Validate marks
        if (numValue !== null && (numValue < 0 || numValue > maxMarks[tutorialNumber])) {
            return;
        }

        // Update local state
        setStudents(prev => prev.map(s => {
            if (s.id === studentId) {
                return {
                    ...s,
                    tutorials: {
                        ...s.tutorials,
                        [tutorialNumber]: {
                            ...s.tutorials[tutorialNumber],
                            marks: numValue
                        }
                    }
                };
            }
            return s;
        }));

        // Track pending changes
        const key = `${studentId}-${tutorialNumber}`;
        setPendingChanges(prev => ({
            ...prev,
            [key]: {
                student_id: studentId,
                tutorial_number: tutorialNumber,
                marks: numValue,
                max_marks: maxMarks[tutorialNumber]
            }
        }));
    };

    const saveMarks = async () => {
        const changes = Object.values(pendingChanges);
        if (changes.length === 0) {
            setError('No changes to save');
            return;
        }

        setSaving(true);
        setError('');

        try {
            await tutorialAPI.updateBulk(course.id, changes);
            setSuccess(`Saved ${changes.length} mark(s) successfully`);
            setPendingChanges({});
        } catch (err) {
            setError(err.response?.data?.error || 'Failed to save marks');
        } finally {
            setSaving(false);
        }
    };

    const handleSingleSave = async (studentId, tutorialNumber, marks) => {
        try {
            await tutorialAPI.update({
                course_id: course.id,
                student_id: studentId,
                tutorial_number: tutorialNumber,
                marks,
                max_marks: maxMarks[tutorialNumber]
            });

            // Remove from pending changes
            const key = `${studentId}-${tutorialNumber}`;
            setPendingChanges(prev => {
                const newChanges = { ...prev };
                delete newChanges[key];
                return newChanges;
            });

            setSuccess('Mark saved');
            setTimeout(() => setSuccess(''), 2000);
        } catch (err) {
            setError(err.response?.data?.error || 'Failed to save mark');
        }
    };

    const updateMaxMarks = async () => {
        setSaving(true);
        setError('');

        try {
            for (let i = 1; i <= 4; i++) {
                await tutorialAPI.updateMaxMarks(course.id, i, maxMarks[i]);
            }

            // Update all students' max marks in local state
            setStudents(prev => prev.map(s => ({
                ...s,
                tutorials: {
                    1: { ...s.tutorials[1], max_marks: maxMarks[1] },
                    2: { ...s.tutorials[2], max_marks: maxMarks[2] },
                    3: { ...s.tutorials[3], max_marks: maxMarks[3] },
                    4: { ...s.tutorials[4], max_marks: maxMarks[4] }
                }
            })));

            setSuccess('Max marks updated successfully');
            setShowMaxMarksModal(false);
        } catch (err) {
            setError(err.response?.data?.error || 'Failed to update max marks');
        } finally {
            setSaving(false);
        }
    };

    if (!teacherAuthenticated) {
        return null;
    }

    if (loading) {
        return (
            <Container className="page-container d-flex justify-content-center align-items-center">
                <div className="spinner-custom"></div>
            </Container>
        );
    }

    const pendingCount = Object.keys(pendingChanges).length;

    return (
        <Container fluid className="page-container">
            {/* Header */}
            <div className="d-flex justify-content-between align-items-start mb-4 flex-wrap gap-3">
                <div>
                    <h1 className="page-title mb-2">Tutorial Marks</h1>
                    <p className="text-muted-custom mb-1">
                        {course?.course_code} - {course?.course_title}
                    </p>
                    <p className="text-muted-custom mb-0">
                        Teacher: {teacherInfo?.name}
                    </p>
                </div>
                <div className="d-flex gap-2">
                    <Button className="btn-outline-custom" onClick={() => setShowMaxMarksModal(true)}>
                        <FiSettings className="me-2" />
                        Max Marks
                    </Button>
                    <Button
                        className="btn-accent-custom"
                        onClick={saveMarks}
                        disabled={saving || pendingCount === 0}
                    >
                        {saving ? (
                            <span className="spinner-border spinner-border-sm me-2" />
                        ) : (
                            <FiSave className="me-2" />
                        )}
                        Save All {pendingCount > 0 && `(${pendingCount})`}
                    </Button>
                    <Button className="btn-danger-custom" onClick={handleLogout}>
                        <FiLogOut className="me-2" />
                        Logout
                    </Button>
                </div>
            </div>

            {error && <Alert className="alert-danger-custom mb-3" onClose={() => setError('')} dismissible>{error}</Alert>}
            {success && <Alert className="alert-success-custom mb-3" onClose={() => setSuccess('')} dismissible>{success}</Alert>}

            {/* Marks Table */}
            <div className="card-custom">
                <div className="card-body-custom p-0">
                    <div className="table-responsive">
                        <Table className="table-custom mb-0">
                            <thead>
                                <tr>
                                    <th>Roll</th>
                                    <th>Name</th>
                                    <th>Year</th>
                                    <th style={{ textAlign: 'center' }}>
                                        Tutorial 1
                                        <br />
                                        <small style={{ fontWeight: 'normal' }}>Max: {maxMarks[1]}</small>
                                    </th>
                                    <th style={{ textAlign: 'center' }}>
                                        Tutorial 2
                                        <br />
                                        <small style={{ fontWeight: 'normal' }}>Max: {maxMarks[2]}</small>
                                    </th>
                                    <th style={{ textAlign: 'center' }}>
                                        Tutorial 3
                                        <br />
                                        <small style={{ fontWeight: 'normal' }}>Max: {maxMarks[3]}</small>
                                    </th>
                                    <th style={{ textAlign: 'center' }}>
                                        Tutorial 4
                                        <br />
                                        <small style={{ fontWeight: 'normal' }}>Max: {maxMarks[4]}</small>
                                    </th>
                                    <th style={{ textAlign: 'center' }}>Total</th>
                                </tr>
                            </thead>
                            <tbody>
                                {students.map(student => {
                                    const total = [1, 2, 3, 4].reduce((sum, num) => {
                                        const marks = student.tutorials[num]?.marks;
                                        return sum + (marks || 0);
                                    }, 0);
                                    const maxTotal = maxMarks[1] + maxMarks[2] + maxMarks[3] + maxMarks[4];

                                    return (
                                        <tr key={student.id}>
                                            <td style={{ fontFamily: 'var(--font-body)' }}>{student.roll_number}</td>
                                            <td>{student.name}</td>
                                            <td>
                                                <span className="badge-custom badge-primary">Y{student.year}</span>
                                            </td>
                                            {[1, 2, 3, 4].map(num => {
                                                const key = `${student.id}-${num}`;
                                                const hasChange = pendingChanges[key];

                                                return (
                                                    <td key={num} style={{ textAlign: 'center' }}>
                                                        <Form.Control
                                                            type="number"
                                                            min="0"
                                                            max={maxMarks[num]}
                                                            step="0.5"
                                                            value={student.tutorials[num]?.marks ?? ''}
                                                            onChange={(e) => handleMarksChange(student.id, num, e.target.value)}
                                                            onBlur={() => {
                                                                if (hasChange) {
                                                                    handleSingleSave(student.id, num, student.tutorials[num]?.marks);
                                                                }
                                                            }}
                                                            className="form-control-custom"
                                                            style={{
                                                                width: '70px',
                                                                margin: '0 auto',
                                                                textAlign: 'center',
                                                                borderColor: hasChange ? 'var(--warning)' : undefined
                                                            }}
                                                        />
                                                    </td>
                                                );
                                            })}
                                            <td style={{ textAlign: 'center', fontFamily: 'var(--font-heading)', color: 'var(--primary)' }}>
                                                {total}/{maxTotal}
                                            </td>
                                        </tr>
                                    );
                                })}
                                {students.length === 0 && (
                                    <tr>
                                        <td colSpan="8" className="text-center py-4 text-muted-custom">
                                            No students found for this course
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </Table>
                    </div>
                </div>
            </div>

            {/* Max Marks Modal */}
            <Modal show={showMaxMarksModal} onHide={() => setShowMaxMarksModal(false)} className="modal-custom" centered>
                <Modal.Header closeButton>
                    <Modal.Title>Configure Max Marks</Modal.Title>
                </Modal.Header>
                <Modal.Body>
                    <p className="text-muted-custom mb-3">
                        Set the maximum marks for each tutorial (10, 15, or 20)
                    </p>
                    <Row className="g-3">
                        {[1, 2, 3, 4].map(num => (
                            <Col xs={6} key={num}>
                                <Form.Group>
                                    <Form.Label className="form-label-custom">Tutorial {num}</Form.Label>
                                    <Form.Select
                                        className="form-select-custom"
                                        value={maxMarks[num]}
                                        onChange={(e) => setMaxMarks(prev => ({
                                            ...prev,
                                            [num]: parseInt(e.target.value)
                                        }))}
                                    >
                                        <option value="10">10 marks</option>
                                        <option value="15">15 marks</option>
                                        <option value="20">20 marks</option>
                                    </Form.Select>
                                </Form.Group>
                            </Col>
                        ))}
                    </Row>
                </Modal.Body>
                <Modal.Footer>
                    <Button variant="secondary" onClick={() => setShowMaxMarksModal(false)}>
                        Cancel
                    </Button>
                    <Button className="btn-primary-custom" onClick={updateMaxMarks} disabled={saving}>
                        {saving ? 'Saving...' : 'Save'}
                    </Button>
                </Modal.Footer>
            </Modal>
        </Container>
    );
};

export default MarksEntry;
