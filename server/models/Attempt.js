const mongoose = require('mongoose');

const attemptSchema = new mongoose.Schema({
  student: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  quiz: { type: mongoose.Schema.Types.ObjectId, ref: 'Quiz', required: true },
  course: { type: mongoose.Schema.Types.ObjectId, ref: 'Course', required: true, index: true },
  score: Number,
  total: Number,
  percent: Number,
  passed: Boolean,
  answers: [Number]
}, { timestamps: true });

module.exports = mongoose.model('Attempt', attemptSchema);
