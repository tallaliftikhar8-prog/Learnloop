const router = require('express').Router();
const Course = require('../models/Course');
const Lesson = require('../models/Lesson');
const Enrollment = require('../models/Enrollment');
const Attempt = require('../models/Attempt');
const ah = require('../middleware/ah');
const { role } = require('../middleware/auth');
const { lessonCounts, pct } = require('./courses');

router.post('/courses/:id/enroll', role('student'), ah(async (req, res) => {
  const course = await Course.findById(req.params.id);
  if (!course || !course.published) return res.status(404).json({ message: 'Course not found' });
  const e = await Enrollment.findOneAndUpdate(
    { student: req.user.id, course: course._id },
    { $setOnInsert: { completedLessons: [], lastActive: new Date() } },
    { upsert: true, new: true }
  );
  res.json(e);
}));

router.post('/lessons/:lid/complete', role('student'), ah(async (req, res) => {
  const lesson = await Lesson.findById(req.params.lid);
  if (!lesson) return res.status(404).json({ message: 'Lesson not found' });
  const e = await Enrollment.findOne({ student: req.user.id, course: lesson.course });
  if (!e) return res.status(403).json({ message: 'Enroll in this course first' });
  const updated = await Enrollment.findByIdAndUpdate(
    e._id, { $addToSet: { completedLessons: lesson._id }, $set: { lastActive: new Date() } }, { new: true });
  res.json({ completed: updated.completedLessons.map(String) });
}));

// Students only ever read their own progress (NFR-14)
router.get('/student/dashboard', role('student'), ah(async (req, res) => {
  const ens = (await Enrollment.find({ student: req.user.id })
    .populate({ path: 'course', populate: { path: 'instructor', select: 'name' } })
    .sort({ lastActive: -1 })).filter((e) => e.course);
  const lc = await lessonCounts(ens.map((e) => e.course._id));
  const courses = ens.map((e) => {
    const total = lc[e.course.id] || 0;
    const done = e.completedLessons.length;
    return {
      ...e.course.toJSON(), instructor: undefined, instructorName: e.course.instructor?.name,
      lessonCount: total, completed: done, percent: pct(done, total)
    };
  });
  const attempts = await Attempt.find({ student: req.user.id }).populate('quiz', 'title').sort({ createdAt: -1 });
  const avg = attempts.length ? Math.round(attempts.reduce((s, a) => s + a.percent, 0) / attempts.length) : null;
  res.json({
    stats: {
      enrolled: courses.length, lessonsCompleted: courses.reduce((s, c) => s + c.completed, 0),
      quizAverage: avg, attempts: attempts.length
    },
    courses,
    attempts: attempts.map((a) => ({
      id: a.id, quiz: a.quiz?.title || 'Quiz', score: a.score, total: a.total, passed: a.passed, submittedAt: a.createdAt
    }))
  });
}));

module.exports = router;
