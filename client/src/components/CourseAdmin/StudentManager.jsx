import React, { useState, useEffect, useRef } from 'react';
import { Row, Col, Form, Button, Table, Modal, Alert } from 'react-bootstrap';
import { FiPlus, FiEdit2, FiTrash2, FiUpload, FiCamera, FiCheck } from 'react-icons/fi';
import { studentAPI, sessionAPI } from '../../services/api';
import * as faceapi from 'face-api.js';

const StudentManager = () => {
    const [students, setStudents] = useState([]);
    const [sessions, setSessions] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');

    const [filterSession, setFilterSession] = useState('');
    const [modelsLoaded, setModelsLoaded] = useState(false);

    const [showModal, setShowModal] = useState(false);
    const [editingStudent, setEditingStudent] = useState(null);
    const [formData, setFormData] = useState({
        roll_number: '',
        name: '',
        session_id: '',
        year: 1
    });

    const [showImportModal, setShowImportModal] = useState(false);
    const [importSessionId, setImportSessionId] = useState('');
    const [csvFile, setCsvFile] = useState(null);
    const [importing, setImporting] = useState(false);

    const [showPhotoModal, setShowPhotoModal] = useState(false);
    const [photoStudent, setPhotoStudent] = useState(null);
    const [photoFile, setPhotoFile] = useState(null);
    const [uploadingPhoto, setUploadingPhoto] = useState(false);
    const [extractingFace, setExtractingFace] = useState(false);

    const [showDeleteModal, setShowDeleteModal] = useState(false);
    const [deletingStudent, setDeletingStudent] = useState(null);

    const photoInputRef = useRef(null);
    const csvInputRef = useRef(null);

    useEffect(() => {
        loadFaceModels();
        fetchSessions();
    }, []);

    useEffect(() => {
        if (filterSession) {
            fetchStudents(filterSession);
        }
    }, [filterSession]);

    const loadFaceModels = async () => {
        try {
            const MODEL_URL = '/models';
            await Promise.all([
                faceapi.nets.tinyFaceDetector.loadFromUri(MODEL_URL),
                faceapi.nets.faceLandmark68Net.loadFromUri(MODEL_URL),
                faceapi.nets.faceRecognitionNet.loadFromUri(MODEL_URL)
            ]);
            setModelsLoaded(true);
        } catch (err) {
            console.error('Failed to load face models:', err);
        }
    };

    const fetchSessions = async () => {
        try {
            const response = await sessionAPI.getAll();
            setSessions(response.data);
            if (response.data.length > 0) {
                setFilterSession(response.data[0].id.toString());
            }
        } catch (err) {
            setError('Failed to load sessions');
        }
    };

    const fetchStudents = async (sessionId) => {
        setLoading(true);
        try {
            const response = await studentAPI.getBySession(sessionId);
            setStudents(response.data);
        } catch (err) {
            setError('Failed to load students');
        } finally {
            setLoading(false);
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        setSuccess('');

        try {
            if (editingStudent) {
                await studentAPI.update(editingStudent.id, formData);
                setSuccess('Student updated successfully');
            } else {
                await studentAPI.create(formData);
                setSuccess('Student created successfully');
            }

            setShowModal(false);
            setEditingStudent(null);
            resetForm();
            if (filterSession) {
                fetchStudents(filterSession);
            }
        } catch (err) {
            setError(err.response?.data?.error || 'Operation failed');
        }
    };

    const resetForm = () => {
        setFormData({
            roll_number: '',
            name: '',
            session_id: filterSession,
            year: 1
        });
    };

    const handleEdit = (student) => {
        setEditingStudent(student);
        setFormData({
            roll_number: student.roll_number,
            name: student.name,
            session_id: filterSession,
            year: student.year
        });
        setShowModal(true);
    };

    const handleDelete = async () => {
        try {
            await studentAPI.delete(deletingStudent.id);
            setSuccess('Student deleted successfully');
            setShowDeleteModal(false);
            setDeletingStudent(null);
            if (filterSession) {
                fetchStudents(filterSession);
            }
        } catch (err) {
            setError(err.response?.data?.error || 'Delete failed');
        }
    };

    const handleCsvImport = async () => {
        if (!csvFile || !importSessionId) {
            setError('Please select a session and CSV file');
            return;
        }

        setImporting(true);
        setError('');

        try {
            const formData = new FormData();
            formData.append('csv', csvFile);
            formData.append('session_id', importSessionId);

            const response = await studentAPI.import(formData);
            setSuccess(response.data.message);
            setShowImportModal(false);
            setCsvFile(null);
            csvInputRef.current.value = '';

            if (filterSession) {
                fetchStudents(filterSession);
            }
        } catch (err) {
            setError(err.response?.data?.error || 'Import failed');
        } finally {
            setImporting(false);
        }
    };

    const handlePhotoUpload = async () => {
        if (!photoFile || !photoStudent) return;

        setUploadingPhoto(true);
        setError('');

        try {
            const formData = new FormData();
            formData.append('photo', photoFile);

            await studentAPI.uploadPhoto(photoStudent.id, formData);

            // Extract face descriptor if models are loaded
            if (modelsLoaded) {
                setExtractingFace(true);
                await extractAndSaveFaceDescriptor(photoStudent.id, photoFile);
            }

            setSuccess('Photo uploaded successfully');
            setShowPhotoModal(false);
            setPhotoFile(null);
            setPhotoStudent(null);

            if (filterSession) {
                fetchStudents(filterSession);
            }
        } catch (err) {
            setError(err.response?.data?.error || 'Upload failed');
        } finally {
            setUploadingPhoto(false);
            setExtractingFace(false);
        }
    };

    const extractAndSaveFaceDescriptor = async (studentId, file) => {
        try {
            const img = await faceapi.bufferToImage(file);
            const detection = await faceapi
                .detectSingleFace(img, new faceapi.TinyFaceDetectorOptions())
                .withFaceLandmarks()
                .withFaceDescriptor();

            if (detection) {
                const descriptor = Array.from(detection.descriptor);
                await studentAPI.updateFaceDescriptor(studentId, descriptor);
            } else {
                console.warn('No face detected in the image');
            }
        } catch (err) {
            console.error('Face extraction error:', err);
        }
    };

    const openAddModal = () => {
        setEditingStudent(null);
        resetForm();
        setShowModal(true);
    };

    return (
        <>
            <div className="d-flex justify-content-between align-items-center mb-4 flex-wrap gap-3">
                <h3 style={{ fontFamily: 'var(--font-heading)', margin: 0 }}>Student Management</h3>
                <div className="d-flex gap-3 flex-wrap">
                    <Form.Select
                        className="form-select-custom"
                        style={{ width: 'auto' }}
                        value={filterSession}
                        onChange={(e) => setFilterSession(e.target.value)}
                    >
                        {sessions.map(s => (
                            <option key={s.id} value={s.id}>{s.name}</option>
                        ))}
                    </Form.Select>
                    <Button className="btn-outline-custom" onClick={() => setShowImportModal(true)}>
                        <FiUpload className="me-2" />
                        Import CSV
                    </Button>
                    <Button className="btn-accent-custom" onClick={openAddModal}>
                        <FiPlus className="me-2" />
                        Add Student
                    </Button>
                </div>
            </div>

            {error && <Alert className="alert-danger-custom mb-3">{error}</Alert>}
            {success && <Alert className="alert-success-custom mb-3">{success}</Alert>}

            {loading ? (
                <div className="text-center py-4"><div className="spinner-custom mx-auto"></div></div>
            ) : (
                <Table className="table-custom">
                    <thead>
                        <tr>
                            <th>Roll Number</th>
                            <th>Name</th>
                            <th>Email</th>
                            <th>Year</th>
                            <th>Status</th>
                            <th>Photo</th>
                            <th>Face Data</th>
                            <th>Actions</th>
                        </tr>
                    </thead>
                    <tbody>
                        {students.map(student => (
                            <tr key={student.id}>
                                <td style={{ fontFamily: 'var(--font-body)' }}>{student.roll_number}</td>
                                <td>{student.name}</td>
                                <td style={{ fontFamily: 'var(--font-body)', fontSize: '0.85rem' }}>
                                    {student.email || <span className="text-muted-custom">-</span>}
                                </td>
                                <td>
                                    <span className="badge-custom badge-primary">Year {student.year}</span>
                                </td>
                                <td>
                                    {student.is_registered ? (
                                        <span className="badge-custom badge-success">
                                            <FiCheck className="me-1" /> Registered
                                        </span>
                                    ) : (
                                        <span className="badge-custom badge-secondary">Admin Added</span>
                                    )}
                                </td>
                                <td>
                                    {student.photo_path ? (
                                        <img
                                            src={`http://localhost:5000/${student.photo_path}`}
                                            alt={student.name}
                                            style={{
                                                width: '40px',
                                                height: '40px',
                                                borderRadius: '50%',
                                                objectFit: 'cover',
                                                border: '2px solid var(--border)'
                                            }}
                                        />
                                    ) : (
                                        <span className="text-muted-custom">No photo</span>
                                    )}
                                </td>
                                <td>
                                    {student.photo_path ? (
                                        <span className="badge-custom badge-success">
                                            <FiCheck className="me-1" /> Ready
                                        </span>
                                    ) : (
                                        <span className="badge-custom badge-warning">Pending</span>
                                    )}
                                </td>
                                <td>
                                    <Button
                                        variant="link"
                                        className="p-1 me-2"
                                        style={{ color: 'var(--accent)' }}
                                        onClick={() => {
                                            setPhotoStudent(student);
                                            setShowPhotoModal(true);
                                        }}
                                        title="Upload Photo"
                                    >
                                        <FiCamera />
                                    </Button>
                                    <Button
                                        variant="link"
                                        className="text-primary-custom p-1 me-2"
                                        onClick={() => handleEdit(student)}
                                        title="Edit"
                                    >
                                        <FiEdit2 />
                                    </Button>
                                    <Button
                                        variant="link"
                                        className="p-1"
                                        style={{ color: 'var(--danger)' }}
                                        onClick={() => {
                                            setDeletingStudent(student);
                                            setShowDeleteModal(true);
                                        }}
                                        title="Delete"
                                    >
                                        <FiTrash2 />
                                    </Button>
                                </td>
                            </tr>
                        ))}
                        {students.length === 0 && (
                            <tr>
                                <td colSpan="8" className="text-center py-4 text-muted-custom">
                                    No students found in this session
                                </td>
                            </tr>
                        )}
                    </tbody>
                </Table>
            )}

            {/* Add/Edit Modal */}
            <Modal show={showModal} onHide={() => setShowModal(false)} className="modal-custom" centered>
                <Modal.Header closeButton>
                    <Modal.Title>{editingStudent ? 'Edit Student' : 'Add Student'}</Modal.Title>
                </Modal.Header>
                <Form onSubmit={handleSubmit}>
                    <Modal.Body>
                        <Row className="g-3">
                            <Col md={6}>
                                <Form.Group>
                                    <Form.Label className="form-label-custom">Roll Number</Form.Label>
                                    <Form.Control
                                        className="form-control-custom"
                                        placeholder="e.g., 2314013"
                                        value={formData.roll_number}
                                        onChange={(e) => setFormData({ ...formData, roll_number: e.target.value })}
                                        required
                                    />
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
                            <Col xs={12}>
                                <Form.Group>
                                    <Form.Label className="form-label-custom">Full Name</Form.Label>
                                    <Form.Control
                                        className="form-control-custom"
                                        placeholder="Enter student's name"
                                        value={formData.name}
                                        onChange={(e) => setFormData({ ...formData, name: e.target.value })}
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
                            {editingStudent ? 'Update' : 'Create'}
                        </Button>
                    </Modal.Footer>
                </Form>
            </Modal>

            {/* CSV Import Modal */}
            <Modal show={showImportModal} onHide={() => setShowImportModal(false)} className="modal-custom" centered>
                <Modal.Header closeButton>
                    <Modal.Title>Import Students from CSV</Modal.Title>
                </Modal.Header>
                <Modal.Body>
                    <p className="text-muted-custom mb-3">
                        CSV should have columns: roll_number (or roll), name, year
                    </p>
                    <Row className="g-3">
                        <Col xs={12}>
                            <Form.Group>
                                <Form.Label className="form-label-custom">Session</Form.Label>
                                <Form.Select
                                    className="form-select-custom"
                                    value={importSessionId}
                                    onChange={(e) => setImportSessionId(e.target.value)}
                                    required
                                >
                                    <option value="">Select Session</option>
                                    {sessions.map(s => (
                                        <option key={s.id} value={s.id}>{s.full_name}</option>
                                    ))}
                                </Form.Select>
                            </Form.Group>
                        </Col>
                        <Col xs={12}>
                            <Form.Group>
                                <Form.Label className="form-label-custom">CSV File</Form.Label>
                                <Form.Control
                                    type="file"
                                    ref={csvInputRef}
                                    accept=".csv"
                                    className="form-control-custom"
                                    onChange={(e) => setCsvFile(e.target.files[0])}
                                />
                            </Form.Group>
                        </Col>
                    </Row>
                </Modal.Body>
                <Modal.Footer>
                    <Button variant="secondary" onClick={() => setShowImportModal(false)}>
                        Cancel
                    </Button>
                    <Button className="btn-primary-custom" onClick={handleCsvImport} disabled={importing}>
                        {importing ? 'Importing...' : 'Import'}
                    </Button>
                </Modal.Footer>
            </Modal>

            {/* Photo Upload Modal */}
            <Modal show={showPhotoModal} onHide={() => setShowPhotoModal(false)} className="modal-custom" centered>
                <Modal.Header closeButton>
                    <Modal.Title>Upload Photo - {photoStudent?.name}</Modal.Title>
                </Modal.Header>
                <Modal.Body>
                    <p className="text-muted-custom mb-3">
                        Upload a clear front-facing photo for face recognition
                    </p>
                    <Form.Group>
                        <Form.Control
                            type="file"
                            ref={photoInputRef}
                            accept="image/*"
                            className="form-control-custom"
                            onChange={(e) => setPhotoFile(e.target.files[0])}
                        />
                    </Form.Group>
                    {photoFile && (
                        <div className="mt-3 text-center">
                            <img
                                src={URL.createObjectURL(photoFile)}
                                alt="Preview"
                                style={{
                                    maxWidth: '200px',
                                    maxHeight: '200px',
                                    borderRadius: 'var(--radius-md)',
                                    border: '2px solid var(--border)'
                                }}
                            />
                        </div>
                    )}
                    {extractingFace && (
                        <p className="text-center mt-3 text-accent-custom">
                            Extracting face data...
                        </p>
                    )}
                </Modal.Body>
                <Modal.Footer>
                    <Button variant="secondary" onClick={() => setShowPhotoModal(false)}>
                        Cancel
                    </Button>
                    <Button
                        className="btn-primary-custom"
                        onClick={handlePhotoUpload}
                        disabled={uploadingPhoto || !photoFile}
                    >
                        {uploadingPhoto ? 'Uploading...' : 'Upload'}
                    </Button>
                </Modal.Footer>
            </Modal>

            {/* Delete Modal */}
            <Modal show={showDeleteModal} onHide={() => setShowDeleteModal(false)} className="modal-custom" centered>
                <Modal.Header closeButton>
                    <Modal.Title>Confirm Delete</Modal.Title>
                </Modal.Header>
                <Modal.Body>
                    <p>Are you sure you want to delete student <strong>{deletingStudent?.name}</strong> ({deletingStudent?.roll_number})?</p>
                    <p className="text-muted-custom mb-0">
                        This will also delete all attendance and tutorial data for this student.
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

export default StudentManager;
