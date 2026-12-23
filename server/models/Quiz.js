const mongoose = require('mongoose');

const questionSchema = new mongoose.Schema({
  text: { type: String, required: true, trim: true },
  options: { type: [String], validate: (v) => v.length >= 2 && v.length <= 6 },
  correctIndex: { type: Number, required: true, min: 0 }
});

const quizSchema = new mongoose.Schema({
  course: { type: mongoose.Schema.Types.ObjectId, ref: 'Course', required: true, unique: true },
  title: { type: String, required: true, trim: true },
  timeLimit: { type: Number, default: 15, min: 1, max: 300 },      // minutes
  passingScore: { type: Number, default: 50, min: 0, max: 100 },   // percent
  attemptsAllowed: { type: Number, default: 0, min: 0 },           // 0 = unlimited
  questions: [questionSchema]
}, { timestamps: true });

module.exports = mongoose.model('Quiz', quizSchema);
