const https = require('https');
const fs = require('fs');
const path = require('path');

const MODELS_DIR = path.join(__dirname, '../client/public/models');

const MODELS = [
    'tiny_face_detector_model-weights_manifest.json',
    'tiny_face_detector_model-shard1',
    'face_landmark_68_model-weights_manifest.json',
    'face_landmark_68_model-shard1',
    'face_recognition_model-weights_manifest.json',
    'face_recognition_model-shard1'
];

const BASE_URL = 'https://raw.githubusercontent.com/justadudewhohacks/face-api.js/master/weights';

// Create models directory if it doesn't exist
if (!fs.existsSync(MODELS_DIR)) {
    fs.mkdirSync(MODELS_DIR, { recursive: true });
}

console.log('Downloading face-api.js models...\n');

const downloadFile = (filename) => {
    return new Promise((resolve, reject) => {
        const url = `${BASE_URL}/${filename}`;
        const filePath = path.join(MODELS_DIR, filename);

        // Skip if file already exists
        if (fs.existsSync(filePath)) {
            console.log(`[SKIP] ${filename} (already exists)`);
            resolve();
            return;
        }

        const file = fs.createWriteStream(filePath);

        https.get(url, (response) => {
            if (response.statusCode === 302 || response.statusCode === 301) {
                // Handle redirect
                https.get(response.headers.location, (redirectResponse) => {
                    redirectResponse.pipe(file);
                    file.on('finish', () => {
                        file.close();
                        console.log(`[OK] ${filename}`);
                        resolve();
                    });
                }).on('error', (err) => {
                    fs.unlink(filePath, () => {});
                    reject(err);
                });
            } else {
                response.pipe(file);
                file.on('finish', () => {
                    file.close();
                    console.log(`[OK] ${filename}`);
                    resolve();
                });
            }
        }).on('error', (err) => {
            fs.unlink(filePath, () => {});
            reject(err);
        });
    });
};

const downloadAll = async () => {
    for (const model of MODELS) {
        try {
            await downloadFile(model);
        } catch (error) {
            console.error(`[ERROR] Failed to download ${model}:`, error.message);
        }
    }
    console.log('\nDone! Models are in:', MODELS_DIR);
};

downloadAll();
