import React, { useState, useEffect } from 'react';
import { Row, Col, Form, Button, Table, Modal, Alert } from 'react-bootstrap';
import { FiPlus, FiEdit2, FiTrash2 } from 'react-icons/fi';
import { courseAPI, sessionAPI, teacherAPI } from '../../services/api';

const CourseManager = () => {
    const [courses, setCourses] = useState([]);
    const [sessions, setSessions] = useState([]);
    const [teachers, setTeachers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');

    const [filterSession, setFilterSession] = useState('all');

    const [showModal, setShowModal] = useState(false);
    const [editingCourse, setEditingCourse] = useState(null);
    const [formData, setFormData] = useState({
        session_id: '',
        course_code: '',
        course_title: '',
        year: 1,
        teacher_id: ''
    });

    const [showDeleteModal, setShowDeleteModal] = useState(false);
    const [deletingCourse, setDeletingCourse] = useState(null);

    useEffect(() => {
        fetchData();
    }, []);

    const fetchData = async () => {
        try {
            const [coursesRes, sessionsRes, teachersRes] = await Promise.all([
                courseAPI.getAll(),
                sessionAPI.getAll(),
                teacherAPI.getAll()
            ]);

            setCourses(coursesRes.data);
            setSessions(sessionsRes.data);
            setTeachers(teachersRes.data);
        } catch (err) {
            setError('Failed to load data');
        } finally {
            setLoading(false);
        }
    };

    const filteredCourses = filterSession === 'all'
        ? courses
        : courses.filter(c => c.session_id === parseInt(filterSession));

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        setSuccess('');

        try {
            const data = {
                ...formData,
                teacher_id: formData.teacher_id || null
            };

            if (editingCourse) {
                await courseAPI.update(editingCourse.id, data);
                setSuccess('Course updated successfully');
            } else {
                await courseAPI.create(data);
                setSuccess('Course created successfully');
            }

            setShowModal(false);
            setEditingCourse(null);
            resetForm();
            fetchData();
        } catch (err) {
            setError(err.response?.data?.error || 'Operation failed');
        }
    };

    const resetForm = () => {
        setFormData({
            session_id: '',
            course_code: '',
            course_title: '',
            year: 1,
            teacher_id: ''
        });
    };

    const handleEdit = (course) => {
        setEditingCourse(course);
        setFormData({
            session_id: course.session_id,
            course_code: course.course_code,
            course_title: course.course_title,
            year: course.year,
            teacher_id: course.teacher_id || ''
        });
        setShowModal(true);
    };

    const handleDelete = async () => {
        try {
            await courseAPI.delete(deletingCourse.id);
            setSuccess('Course deleted successfully');
            setShowDeleteModal(false);
            setDeletingCourse(null);
            fetchData();
        } catch (err) {
            setError(err.response?.data?.error || 'Delete failed');
        }
    };

    const openAddModal = () => {
        setEditingCourse(null);
        resetForm();
        setShowModal(true);
    };

    if (loading) {
        return <div className="text-center py-4"><div className="spinner-custom mx-auto"></div></div>;
    }

    return (
        <>
            <div className="d-flex justify-content-between align-items-center mb-4 flex-wrap gap-3">
                <h3 style={{ fontFamily: 'var(--font-heading)', margin: 0 }}>Course Management</h3>
                <div className="d-flex gap-3">
                    <Form.Select
                        className="form-select-custom"
                        style={{ width: 'auto' }}
                        value={filterSession}
                        onChange={(e) => setFilterSession(e.target.value)}
                    >
                        <option value="all">All Sessions</option>
                        {sessions.map(s => (
                            <option key={s.id} value={s.id}>{s.name}</option>
                        ))}
                    </Form.Select>
                    <Button className="btn-accent-custom" onClick={openAddModal}>
                        <FiPlus className="me-2" />
                        Add Course
                    </Button>
                </div>
            </div>

            {error && <Alert className="alert-danger-custom mb-3">{error}</Alert>}
            {success && <Alert className="alert-success-custom mb-3">{success}</Alert>}

            <Table className="table-custom">
                <thead>
                    <tr>
                        <th>Session</th>
                        <th>Code</th>
                        <th>Title</th>
                        <th>Year</th>
                        <th>Teacher</th>
                        <th>Actions</th>
                    </tr>
                </thead>
                <tbody>
                    {filteredCourses.map(course => (
                        <tr key={course.id}>
                            <td>{course.session_name}</td>
                            <td style={{ fontFamily: 'var(--font-heading)' }}>{course.course_code}</td>
                            <td>{course.course_title}</td>
                            <td>
                                <span className="badge-custom badge-primary">Year {course.year}</span>
                            </td>
                            <td>{course.teacher_name || <span className="text-muted-custom">Unassigned</span>}</td>
                            <td>
                                <Button
                                    variant="link"
                                    className="text-primary-custom p-1 me-2"
                                    onClick={() => handleEdit(course)}
                                    title="Edit"
                                >
                                    <FiEdit2 />
                                </Button>
                                <Button
                                    variant="link"
                                    className="p-1"
                                    style={{ color: 'var(--danger)' }}
                                    onClick={() => {
                                        setDeletingCourse(course);
                                        setShowDeleteModal(true);
                                    }}
                                    title="Delete"
                                >
                                    <FiTrash2 />
                                </Button>
                            </td>
                        </tr>
                    ))}
                    {filteredCourses.length === 0 && (
                        <tr>
                            <td colSpan="6" className="text-center py-4 text-muted-custom">
                                No courses found
                            </td>
                        </tr>
                    )}
                </tbody>
            </Table>

            {/* Add/Edit Modal */}
            <Modal show={showModal} onHide={() => setShowModal(false)} className="modal-custom" centered>
                <Modal.Header closeButton>
                    <Modal.Title>{editingCourse ? 'Edit Course' : 'Add Course'}</Modal.Title>
                </Modal.Header>
                <Form onSubmit={handleSubmit}>
                    <Modal.Body>
                        <Row className="g-3">
                            <Col md={6}>
                                <Form.Group>
                                    <Form.Label className="form-label-custom">Session</Form.Label>
                                    <Form.Select
                                        className="form-select-custom"
                                        value={formData.session_id}
                                        onChange={(e) => setFormData({ ...formData, session_id: e.target.value })}
                                        required
                                        disabled={!!editingCourse}
                                    >
                                        <option value="">Select Session</option>
                                        {sessions.map(s => (
                                            <option key={s.id} value={s.id}>{s.full_name}</option>
                                        ))}
                                    </Form.Select>
                                </Form.Group>
                            </Col>
                            <Col md={6}>
                                <Form.Group>
                                    <Form.Label className="form-label-custom">Year</Form.Label>
                                    <Form.Select
                                        className="form-select-custom"
                                        value={formData.year}
                                        onChange={(e) => setFormData({ ...formData, year: parseInt(e.target.value) })}
                                        required
                                    >
                                        <option value="1">1st Year</option>
                                        <option value="2">2nd Year</option>
                                        <option value="3">3rd Year</option>
                                        <option value="4">4th Year</option>
                                    </Form.Select>
                                </Form.Group>
                            </Col>
                            <Col md={6}>
                                <Form.Group>
                                    <Form.Label className="form-label-custom">Course Code</Form.Label>
                                    <Form.Control
                                        className="form-control-custom"
                                        placeholder="e.g., CSE101"
                                        value={formData.course_code}
                                        onChange={(e) => setFormData({ ...formData, course_code: e.target.value })}
                                        required
                                    />
                                </Form.Group>
                            </Col>
                            <Col md={6}>
                                <Form.Group>
                                    <Form.Label className="form-label-custom">Assigned Teacher</Form.Label>
                                    <Form.Select
                                        className="form-select-custom"
                                        value={formData.teacher_id}
                                        onChange={(e) => setFormData({ ...formData, teacher_id: e.target.value })}
                                    >
                                        <option value="">Select Teacher (Optional)</option>
                                        {teachers.map(t => (
                                            <option key={t.id} value={t.id}>{t.name} ({t.user_id})</option>
                                        ))}
                                    </Form.Select>
                                </Form.Group>
                            </Col>
                            <Col xs={12}>
                                <Form.Group>
                                    <Form.Label className="form-label-custom">Course Title</Form.Label>
                                    <Form.Control
                                        className="form-control-custom"
                                        placeholder="e.g., Introduction to Programming"
                                        value={formData.course_title}
                                        onChange={(e) => setFormData({ ...formData, course_title: e.target.value })}
                                        required
                                    />
                                </Form.Group>
                            </Col>
                        </Row>
                    </Modal.Body>
                    <Modal.Footer>
                        <Button variant="secondary" onClick={() => setShowModal(false)}>
                            Cancel
                        </Button>
                        <Button type="submit" className="btn-primary-custom">
                            {editingCourse ? 'Update' : 'Create'}
                        </Button>
                    </Modal.Footer>
                </Form>
            </Modal>

            {/* Delete Modal */}
            <Modal show={showDeleteModal} onHide={() => setShowDeleteModal(false)} className="modal-custom" centered>
                <Modal.Header closeButton>
                    <Modal.Title>Confirm Delete</Modal.Title>
                </Modal.Header>
                <Modal.Body>
                    <p>Are you sure you want to delete course <strong>{deletingCourse?.course_code}</strong>?</p>
                    <p className="text-muted-custom mb-0">
                        This will also delete all attendance and tutorial data for this course.
                    </p>
                </Modal.Body>
                <Modal.Footer>
                    <Button variant="secondary" onClick={() => setShowDeleteModal(false)}>
                        Cancel
                    </Button>
                    <Button className="btn-danger-custom" onClick={handleDelete}>
                        Delete
                    </Button>
                </Modal.Footer>
            </Modal>
        </>
    );
};

export default CourseManager;
