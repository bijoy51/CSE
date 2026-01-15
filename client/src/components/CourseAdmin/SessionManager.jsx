import React, { useState, useEffect } from 'react';
import { Row, Col, Form, Button, Table, Modal, Alert } from 'react-bootstrap';
import { FiPlus, FiEdit2, FiTrash2 } from 'react-icons/fi';
import { sessionAPI } from '../../services/api';

const SessionManager = () => {
    const [sessions, setSessions] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');

    const [showModal, setShowModal] = useState(false);
    const [editingSession, setEditingSession] = useState(null);
    const [formData, setFormData] = useState({ name: '', full_name: '', is_active: true });

    const [showDeleteModal, setShowDeleteModal] = useState(false);
    const [deletingSession, setDeletingSession] = useState(null);

    useEffect(() => {
        fetchSessions();
    }, []);

    const fetchSessions = async () => {
        try {
            const response = await sessionAPI.getAll();
            setSessions(response.data);
        } catch (err) {
            setError('Failed to load sessions');
        } finally {
            setLoading(false);
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        setSuccess('');

        try {
            if (editingSession) {
                await sessionAPI.update(editingSession.id, formData);
                setSuccess('Session updated successfully');
            } else {
                await sessionAPI.create(formData);
                setSuccess('Session created successfully');
            }

            setShowModal(false);
            setEditingSession(null);
            setFormData({ name: '', full_name: '', is_active: true });
            fetchSessions();
        } catch (err) {
            setError(err.response?.data?.error || 'Operation failed');
        }
    };

    const handleEdit = (session) => {
        setEditingSession(session);
        setFormData({
            name: session.name,
            full_name: session.full_name,
            is_active: session.is_active
        });
        setShowModal(true);
    };

    const handleDelete = async () => {
        try {
            await sessionAPI.delete(deletingSession.id);
            setSuccess('Session deleted successfully');
            setShowDeleteModal(false);
            setDeletingSession(null);
            fetchSessions();
        } catch (err) {
            setError(err.response?.data?.error || 'Delete failed');
        }
    };

    const openAddModal = () => {
        setEditingSession(null);
        setFormData({ name: '', full_name: '', is_active: true });
        setShowModal(true);
    };

    if (loading) {
        return <div className="text-center py-4"><div className="spinner-custom mx-auto"></div></div>;
    }

    return (
        <>
            <div className="d-flex justify-content-between align-items-center mb-4">
                <h3 style={{ fontFamily: 'var(--font-heading)', margin: 0 }}>Session Management</h3>
                <Button className="btn-accent-custom" onClick={openAddModal}>
                    <FiPlus className="me-2" />
                    Add Session
                </Button>
            </div>

            {error && <Alert className="alert-danger-custom mb-3">{error}</Alert>}
            {success && <Alert className="alert-success-custom mb-3">{success}</Alert>}

            <Table className="table-custom">
                <thead>
                    <tr>
                        <th>Name</th>
                        <th>Full Name</th>
                        <th>Students</th>
                        <th>Courses</th>
                        <th>Status</th>
                        <th>Actions</th>
                    </tr>
                </thead>
                <tbody>
                    {sessions.map(session => (
                        <tr key={session.id}>
                            <td style={{ fontFamily: 'var(--font-heading)' }}>{session.name}</td>
                            <td>{session.full_name}</td>
                            <td>{session.student_count}</td>
                            <td>{session.course_count}</td>
                            <td>
                                <span className={`badge-custom ${session.is_active ? 'badge-success' : 'badge-warning'}`}>
                                    {session.is_active ? 'Active' : 'Inactive'}
                                </span>
                            </td>
                            <td>
                                <Button
                                    variant="link"
                                    className="text-primary-custom p-1 me-2"
                                    onClick={() => handleEdit(session)}
                                    title="Edit"
                                >
                                    <FiEdit2 />
                                </Button>
                                <Button
                                    variant="link"
                                    className="p-1"
                                    style={{ color: 'var(--danger)' }}
                                    onClick={() => {
                                        setDeletingSession(session);
                                        setShowDeleteModal(true);
                                    }}
                                    title="Delete"
                                >
                                    <FiTrash2 />
                                </Button>
                            </td>
                        </tr>
                    ))}
                    {sessions.length === 0 && (
                        <tr>
                            <td colSpan="6" className="text-center py-4 text-muted-custom">
                                No sessions found
                            </td>
                        </tr>
                    )}
                </tbody>
            </Table>

            {/* Add/Edit Modal */}
            <Modal show={showModal} onHide={() => setShowModal(false)} className="modal-custom" centered>
                <Modal.Header closeButton>
                    <Modal.Title>{editingSession ? 'Edit Session' : 'Add Session'}</Modal.Title>
                </Modal.Header>
                <Form onSubmit={handleSubmit}>
                    <Modal.Body>
                        <Row className="g-3">
                            <Col md={6}>
                                <Form.Group>
                                    <Form.Label className="form-label-custom">Short Name</Form.Label>
                                    <Form.Control
                                        className="form-control-custom"
                                        placeholder="e.g., 24-25"
                                        value={formData.name}
                                        onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                                        required
                                    />
                                </Form.Group>
                            </Col>
                            <Col md={6}>
                                <Form.Group>
                                    <Form.Label className="form-label-custom">Full Name</Form.Label>
                                    <Form.Control
                                        className="form-control-custom"
                                        placeholder="e.g., 2024-2025"
                                        value={formData.full_name}
                                        onChange={(e) => setFormData({ ...formData, full_name: e.target.value })}
                                        required
                                    />
                                </Form.Group>
                            </Col>
                            <Col xs={12}>
                                <Form.Check
                                    type="switch"
                                    id="is-active"
                                    label="Active Session"
                                    checked={formData.is_active}
                                    onChange={(e) => setFormData({ ...formData, is_active: e.target.checked })}
                                    style={{ color: 'var(--text)' }}
                                />
                            </Col>
                        </Row>
                    </Modal.Body>
                    <Modal.Footer>
                        <Button variant="secondary" onClick={() => setShowModal(false)}>
                            Cancel
                        </Button>
                        <Button type="submit" className="btn-primary-custom">
                            {editingSession ? 'Update' : 'Create'}
                        </Button>
                    </Modal.Footer>
                </Form>
            </Modal>

            {/* Delete Confirmation Modal */}
            <Modal show={showDeleteModal} onHide={() => setShowDeleteModal(false)} className="modal-custom" centered>
                <Modal.Header closeButton>
                    <Modal.Title>Confirm Delete</Modal.Title>
                </Modal.Header>
                <Modal.Body>
                    <p>Are you sure you want to delete session <strong>{deletingSession?.name}</strong>?</p>
                    <p className="text-muted-custom mb-0">
                        This will also delete all students, courses, attendance, and tutorial data for this session.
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

export default SessionManager;
