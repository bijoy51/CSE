import React, { useState, useEffect } from 'react';
import { Row, Col, Form, Button, Table, Modal, Alert } from 'react-bootstrap';
import { FiPlus, FiEdit2, FiTrash2, FiEye, FiEyeOff } from 'react-icons/fi';
import { teacherAPI } from '../../services/api';

const TeacherManager = () => {
    const [teachers, setTeachers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');

    const [showModal, setShowModal] = useState(false);
    const [editingTeacher, setEditingTeacher] = useState(null);
    const [showPassword, setShowPassword] = useState(false);
    const [formData, setFormData] = useState({
        name: '',
        user_id: '',
        password: ''
    });

    const [showDeleteModal, setShowDeleteModal] = useState(false);
    const [deletingTeacher, setDeletingTeacher] = useState(null);

    useEffect(() => {
        fetchTeachers();
    }, []);

    const fetchTeachers = async () => {
        try {
            const response = await teacherAPI.getAll();
            setTeachers(response.data);
        } catch (err) {
            setError('Failed to load teachers');
        } finally {
            setLoading(false);
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        setSuccess('');

        try {
            if (editingTeacher) {
                const updateData = {
                    name: formData.name,
                    user_id: formData.user_id
                };
                if (formData.password) {
                    updateData.password = formData.password;
                }
                await teacherAPI.update(editingTeacher.id, updateData);
                setSuccess('Teacher updated successfully');
            } else {
                if (!formData.password) {
                    setError('Password is required for new teacher');
                    return;
                }
                await teacherAPI.create(formData);
                setSuccess('Teacher created successfully');
            }

            setShowModal(false);
            setEditingTeacher(null);
            resetForm();
            fetchTeachers();
        } catch (err) {
            setError(err.response?.data?.error || 'Operation failed');
        }
    };

    const resetForm = () => {
        setFormData({ name: '', user_id: '', password: '' });
        setShowPassword(false);
    };

    const handleEdit = (teacher) => {
        setEditingTeacher(teacher);
        setFormData({
            name: teacher.name,
            user_id: teacher.user_id,
            password: ''
        });
        setShowModal(true);
    };

    const handleDelete = async () => {
        try {
            await teacherAPI.delete(deletingTeacher.id);
            setSuccess('Teacher deleted successfully');
            setShowDeleteModal(false);
            setDeletingTeacher(null);
            fetchTeachers();
        } catch (err) {
            setError(err.response?.data?.error || 'Delete failed');
        }
    };

    const openAddModal = () => {
        setEditingTeacher(null);
        resetForm();
        setShowModal(true);
    };

    if (loading) {
        return <div className="text-center py-4"><div className="spinner-custom mx-auto"></div></div>;
    }

    return (
        <>
            <div className="d-flex justify-content-between align-items-center mb-4">
                <h3 style={{ fontFamily: 'var(--font-heading)', margin: 0 }}>Teacher Management</h3>
                <Button className="btn-accent-custom" onClick={openAddModal}>
                    <FiPlus className="me-2" />
                    Add Teacher
                </Button>
            </div>

            {error && <Alert className="alert-danger-custom mb-3">{error}</Alert>}
            {success && <Alert className="alert-success-custom mb-3">{success}</Alert>}

            <Table className="table-custom">
                <thead>
                    <tr>
                        <th>Name</th>
                        <th>User ID</th>
                        <th>Assigned Courses</th>
                        <th>Created</th>
                        <th>Actions</th>
                    </tr>
                </thead>
                <tbody>
                    {teachers.map(teacher => (
                        <tr key={teacher.id}>
                            <td>{teacher.name}</td>
                            <td style={{ fontFamily: 'var(--font-body)' }}>{teacher.user_id}</td>
                            <td>
                                {teacher.courses.length > 0 ? (
                                    <div className="d-flex flex-wrap gap-1">
                                        {teacher.courses.map(course => (
                                            <span key={course.id} className="badge-custom badge-primary" style={{ fontSize: '0.7rem' }}>
                                                {course.course_code} ({course.session_name})
                                            </span>
                                        ))}
                                    </div>
                                ) : (
                                    <span className="text-muted-custom">No courses</span>
                                )}
                            </td>
                            <td style={{ fontSize: '0.85rem' }}>
                                {new Date(teacher.created_at).toLocaleDateString()}
                            </td>
                            <td>
                                <Button
                                    variant="link"
                                    className="text-primary-custom p-1 me-2"
                                    onClick={() => handleEdit(teacher)}
                                    title="Edit"
                                >
                                    <FiEdit2 />
                                </Button>
                                <Button
                                    variant="link"
                                    className="p-1"
                                    style={{ color: 'var(--danger)' }}
                                    onClick={() => {
                                        setDeletingTeacher(teacher);
                                        setShowDeleteModal(true);
                                    }}
                                    title="Delete"
                                >
                                    <FiTrash2 />
                                </Button>
                            </td>
                        </tr>
                    ))}
                    {teachers.length === 0 && (
                        <tr>
                            <td colSpan="5" className="text-center py-4 text-muted-custom">
                                No teachers found
                            </td>
                        </tr>
                    )}
                </tbody>
            </Table>

            {/* Add/Edit Modal */}
            <Modal show={showModal} onHide={() => setShowModal(false)} className="modal-custom" centered>
                <Modal.Header closeButton>
                    <Modal.Title>{editingTeacher ? 'Edit Teacher' : 'Add Teacher'}</Modal.Title>
                </Modal.Header>
                <Form onSubmit={handleSubmit}>
                    <Modal.Body>
                        <Row className="g-3">
                            <Col xs={12}>
                                <Form.Group>
                                    <Form.Label className="form-label-custom">Full Name</Form.Label>
                                    <Form.Control
                                        className="form-control-custom"
                                        placeholder="Enter teacher's name"
                                        value={formData.name}
                                        onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                                        required
                                    />
                                </Form.Group>
                            </Col>
                            <Col md={6}>
                                <Form.Group>
                                    <Form.Label className="form-label-custom">User ID (Login)</Form.Label>
                                    <Form.Control
                                        className="form-control-custom"
                                        placeholder="e.g., john.doe"
                                        value={formData.user_id}
                                        onChange={(e) => setFormData({ ...formData, user_id: e.target.value })}
                                        required
                                    />
                                </Form.Group>
                            </Col>
                            <Col md={6}>
                                <Form.Group>
                                    <Form.Label className="form-label-custom">
                                        Password {editingTeacher && '(leave blank to keep current)'}
                                    </Form.Label>
                                    <div className="position-relative">
                                        <Form.Control
                                            type={showPassword ? 'text' : 'password'}
                                            className="form-control-custom"
                                            placeholder={editingTeacher ? 'New password' : 'Enter password'}
                                            value={formData.password}
                                            onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                                            required={!editingTeacher}
                                        />
                                        <Button
                                            variant="link"
                                            className="position-absolute"
                                            style={{
                                                right: '10px',
                                                top: '50%',
                                                transform: 'translateY(-50%)',
                                                color: 'var(--text-muted)'
                                            }}
                                            onClick={() => setShowPassword(!showPassword)}
                                            type="button"
                                        >
                                            {showPassword ? <FiEyeOff /> : <FiEye />}
                                        </Button>
                                    </div>
                                </Form.Group>
                            </Col>
                        </Row>
                    </Modal.Body>
                    <Modal.Footer>
                        <Button variant="secondary" onClick={() => setShowModal(false)}>
                            Cancel
                        </Button>
                        <Button type="submit" className="btn-primary-custom">
                            {editingTeacher ? 'Update' : 'Create'}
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
                    <p>Are you sure you want to delete teacher <strong>{deletingTeacher?.name}</strong>?</p>
                    <p className="text-muted-custom mb-0">
                        This teacher will be unassigned from all courses.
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

export default TeacherManager;
