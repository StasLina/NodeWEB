const mongoose = require('mongoose');

const imageSchema = new mongoose.Schema({
  filename: { type: String, required: true },
  originalName: { type: String, required: true },
  status: { type: String, enum: ['processing', 'ready'], default: 'processing' },
  type: { type: String, enum: ['course-cover', 'lesson-image'], required: true },
  path: { type: String },
  processedPath: { type: String },
}, { timestamps: true });

module.exports = mongoose.model('Image', imageSchema);
