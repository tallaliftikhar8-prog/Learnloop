const mongoose = require('mongoose');

const courseSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true },
  description: { type: String, default: '', trim: true },
  about: { type: String, default: '', trim: true },
  learn: { type: [String], default: [] },
  category: { type: String, enum: ['Design', 'Development', 'Business', 'Science', 'Other'], default: 'Design' },
  level: { type: String, enum: ['Beginner', 'Intermediate', 'Advanced'], default: 'Beginner' },
  theme: { type: Number, min: 0, max: 3, default: 0 },
  published: { type: Boolean, default: false },
  instructor: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true }
}, { timestamps: true });

module.exports = mongoose.model('Course', courseSchema);
