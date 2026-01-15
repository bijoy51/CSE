import React, { useState, useEffect, useRef } from 'react';
import { Button, Alert } from 'react-bootstrap';
import { FiCamera, FiX, FiRefreshCw } from 'react-icons/fi';
import * as faceapi from 'face-api.js';

const CameraCapture = ({ faceDescriptors, onMatch, onClose }) => {
    const videoRef = useRef(null);
    const canvasRef = useRef(null);
    const streamRef = useRef(null);

    const [modelsLoaded, setModelsLoaded] = useState(false);
    const [cameraActive, setCameraActive] = useState(false);
    const [processing, setProcessing] = useState(false);
    const [error, setError] = useState('');
    const [lastMatch, setLastMatch] = useState(null);

    const MATCH_THRESHOLD = 0.6; // 60% confidence

    useEffect(() => {
        loadModels();
        return () => stopCamera();
    }, []);

    useEffect(() => {
        if (modelsLoaded) {
            startCamera();
        }
    }, [modelsLoaded]);

    const loadModels = async () => {
        try {
            const MODEL_URL = '/models';
            await Promise.all([
                faceapi.nets.tinyFaceDetector.loadFromUri(MODEL_URL),
                faceapi.nets.faceLandmark68Net.loadFromUri(MODEL_URL),
                faceapi.nets.faceRecognitionNet.loadFromUri(MODEL_URL)
            ]);
            setModelsLoaded(true);
        } catch (err) {
            setError('Failed to load face recognition models');
            console.error(err);
        }
    };

    const startCamera = async () => {
        try {
            const stream = await navigator.mediaDevices.getUserMedia({
                video: {
                    facingMode: 'environment', // Use back camera
                    width: { ideal: 640 },
                    height: { ideal: 480 }
                }
            });

            streamRef.current = stream;
            if (videoRef.current) {
                videoRef.current.srcObject = stream;
                await videoRef.current.play();
                setCameraActive(true);
            }
        } catch (err) {
            // Try front camera if back camera fails
            try {
                const stream = await navigator.mediaDevices.getUserMedia({
                    video: {
                        facingMode: 'user',
                        width: { ideal: 640 },
                        height: { ideal: 480 }
                    }
                });

                streamRef.current = stream;
                if (videoRef.current) {
                    videoRef.current.srcObject = stream;
                    await videoRef.current.play();
                    setCameraActive(true);
                }
            } catch (fallbackErr) {
                setError('Unable to access camera. Please ensure camera permissions are granted.');
                console.error(fallbackErr);
            }
        }
    };

    const stopCamera = () => {
        if (streamRef.current) {
            streamRef.current.getTracks().forEach(track => track.stop());
            streamRef.current = null;
        }
        setCameraActive(false);
    };

    const captureAndRecognize = async () => {
        if (!videoRef.current || !canvasRef.current || processing) return;

        setProcessing(true);
        setError('');
        setLastMatch(null);

        try {
            const video = videoRef.current;
            const canvas = canvasRef.current;
            const ctx = canvas.getContext('2d');

            // Set canvas size to match video
            canvas.width = video.videoWidth;
            canvas.height = video.videoHeight;

            // Draw video frame to canvas
            ctx.drawImage(video, 0, 0);

            // Detect face in the captured frame
            const detection = await faceapi
                .detectSingleFace(canvas, new faceapi.TinyFaceDetectorOptions())
                .withFaceLandmarks()
                .withFaceDescriptor();

            if (!detection) {
                setError('No face detected. Please ensure your face is clearly visible.');
                setProcessing(false);
                return;
            }

            // Compare with stored face descriptors
            const capturedDescriptor = detection.descriptor;
            let bestMatch = null;
            let bestConfidence = 0;

            for (const student of faceDescriptors) {
                if (!student.descriptor || student.descriptor.length !== 128) continue;

                const distance = faceapi.euclideanDistance(
                    capturedDescriptor,
                    new Float32Array(student.descriptor)
                );

                // Convert distance to confidence (lower distance = higher confidence)
                const confidence = 1 - distance;

                if (confidence > bestConfidence && confidence >= MATCH_THRESHOLD) {
                    bestConfidence = confidence;
                    bestMatch = student;
                }
            }

            if (bestMatch) {
                setLastMatch({
                    student: bestMatch,
                    confidence: bestConfidence
                });
                onMatch(bestMatch, bestConfidence);
            } else {
                setError('No matching face found. Try again or use manual override.');
            }
        } catch (err) {
            setError('Face recognition failed. Please try again.');
            console.error(err);
        } finally {
            setProcessing(false);
        }
    };

    const handleClose = () => {
        stopCamera();
        onClose();
    };

    return (
        <div>
            {error && (
                <Alert className="alert-danger-custom mb-3" onClose={() => setError('')} dismissible>
                    {error}
                </Alert>
            )}

            {lastMatch && (
                <Alert className="alert-success-custom mb-3">
                    <strong className="face-match-success">Match Found!</strong>
                    <br />
                    {lastMatch.student.name} ({lastMatch.student.roll_number})
                    <br />
                    Confidence: {(lastMatch.confidence * 100).toFixed(1)}%
                </Alert>
            )}

            {!modelsLoaded ? (
                <div className="text-center py-4">
                    <div className="spinner-custom mx-auto mb-3"></div>
                    <p className="text-muted-custom">Loading face recognition models...</p>
                </div>
            ) : (
                <>
                    <div className="camera-container mb-3" style={{ maxWidth: '640px', margin: '0 auto' }}>
                        <video
                            ref={videoRef}
                            autoPlay
                            playsInline
                            muted
                            style={{ display: cameraActive ? 'block' : 'none' }}
                        />
                        <canvas
                            ref={canvasRef}
                            style={{ display: 'none' }}
                        />
                        {cameraActive && <div className="camera-overlay"></div>}

                        {!cameraActive && (
                            <div className="text-center py-5">
                                <div className="spinner-custom mx-auto mb-3"></div>
                                <p className="text-muted-custom">Starting camera...</p>
                            </div>
                        )}
                    </div>

                    <div className="d-flex justify-content-center gap-3">
                        <Button
                            className="btn-accent-custom btn-lg"
                            onClick={captureAndRecognize}
                            disabled={!cameraActive || processing}
                        >
                            {processing ? (
                                <>
                                    <span className="spinner-border spinner-border-sm me-2" />
                                    Processing...
                                </>
                            ) : (
                                <>
                                    <FiCamera className="me-2" />
                                    Capture & Recognize
                                </>
                            )}
                        </Button>

                        <Button
                            className="btn-outline-custom"
                            onClick={() => {
                                stopCamera();
                                setTimeout(startCamera, 100);
                            }}
                            disabled={processing}
                        >
                            <FiRefreshCw className="me-2" />
                            Reset Camera
                        </Button>

                        <Button
                            className="btn-danger-custom"
                            onClick={handleClose}
                        >
                            <FiX className="me-2" />
                            Close
                        </Button>
                    </div>

                    <p className="text-center text-muted-custom mt-3 mb-0">
                        Position the student's face clearly in the frame and click capture.
                        <br />
                        Minimum match confidence: 60%
                    </p>
                </>
            )}
        </div>
    );
};

export default CameraCapture;
