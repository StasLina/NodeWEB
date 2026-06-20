const sharp = require('sharp');
const path = require('path');
const fs = require('fs');
const Image = require('../models/image.model');

const UPLOAD_DIR = path.resolve(process.env.UPLOAD_DIR || '../uploads');
const WATERMARK_TEXT = process.env.WATERMARK_TEXT || 'EduPlatform';

async function processImage(data) {
  const { filename } = data;
  const originalPath = path.join(UPLOAD_DIR, 'original', filename);
  const processedDir = path.join(UPLOAD_DIR, 'processed');

  if (!fs.existsSync(processedDir)) {
    fs.mkdirSync(processedDir, { recursive: true });
  }

  const processedFilename = `processed_${filename}`;
  const processedPath = path.join(processedDir, processedFilename);

  const svgWatermark = Buffer.from(`
    <svg width="400" height="100" xmlns="http://www.w3.org/2000/svg">
      <text x="50%" y="50%" text-anchor="middle" dy=".3em"
            font-family="Arial" font-size="36" fill="rgba(255,255,255,0.5)"
            transform="rotate(-30, 200, 50)">
        ${WATERMARK_TEXT}
      </text>
    </svg>
  `);

  await sharp(originalPath)
    .resize(1200, 1200, { fit: 'inside', withoutEnlargement: true })
    .jpeg({ quality: 80 })
    .composite([{ input: svgWatermark, gravity: 'center' }])
    .toFile(processedPath);

  const imageRecord = await Image.findOne({ filename });
  if (imageRecord) {
    imageRecord.status = 'ready';
    imageRecord.processedPath = `uploads/processed/${processedFilename}`;
    await imageRecord.save();
  } else {
    await Image.create({
      filename,
      originalName: data.originalName || filename,
      status: 'ready',
      type: data.type || 'course-cover',
      path: originalPath,
      processedPath: `uploads/processed/${processedFilename}`,
    });
  }

  return { filename, processedPath: `uploads/processed/${processedFilename}` };
}

module.exports = { processImage };
