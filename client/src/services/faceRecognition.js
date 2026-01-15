import * as faceapi from 'face-api.js';

const MODEL_URL = '/models';

let modelsLoaded = false;

export const loadModels = async () => {
    if (modelsLoaded) return true;

    try {
        await Promise.all([
            faceapi.nets.tinyFaceDetector.loadFromUri(MODEL_URL),
            faceapi.nets.faceLandmark68Net.loadFromUri(MODEL_URL),
            faceapi.nets.faceRecognitionNet.loadFromUri(MODEL_URL)
        ]);
        modelsLoaded = true;
        return true;
    } catch (error) {
        console.error('Failed to load face-api models:', error);
        return false;
    }
};

export const isModelsLoaded = () => modelsLoaded;

export const extractFaceDescriptor = async (imageElement) => {
    if (!modelsLoaded) {
        await loadModels();
    }

    const detection = await faceapi
        .detectSingleFace(imageElement, new faceapi.TinyFaceDetectorOptions())
        .withFaceLandmarks()
        .withFaceDescriptor();

    if (!detection) {
        return null;
    }

    return Array.from(detection.descriptor);
};

export const extractFaceDescriptorFromFile = async (file) => {
    const img = await faceapi.bufferToImage(file);
    return extractFaceDescriptor(img);
};

export const compareFaces = (descriptor1, descriptor2) => {
    if (!descriptor1 || !descriptor2) return 0;

    const distance = faceapi.euclideanDistance(
        new Float32Array(descriptor1),
        new Float32Array(descriptor2)
    );

    // Convert distance to confidence (0-1)
    // Lower distance = higher confidence
    return 1 - distance;
};

export const findBestMatch = (capturedDescriptor, storedDescriptors, threshold = 0.6) => {
    if (!capturedDescriptor || !storedDescriptors || storedDescriptors.length === 0) {
        return null;
    }

    let bestMatch = null;
    let bestConfidence = 0;

    for (const stored of storedDescriptors) {
        if (!stored.descriptor || stored.descriptor.length !== 128) continue;

        const confidence = compareFaces(capturedDescriptor, stored.descriptor);

        if (confidence > bestConfidence && confidence >= threshold) {
            bestConfidence = confidence;
            bestMatch = {
                ...stored,
                confidence
            };
        }
    }

    return bestMatch;
};

export default {
    loadModels,
    isModelsLoaded,
    extractFaceDescriptor,
    extractFaceDescriptorFromFile,
    compareFaces,
    findBestMatch
};
