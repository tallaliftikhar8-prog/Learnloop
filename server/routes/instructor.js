const router = require('express').Router();
const Course = require('../models/Course');
const Lesson = require('../models/Lesson');
const Enrollment = require('../models/Enrollment');
const Attempt = require('../models/Attempt');
const ah = require('../middleware/ah');
const { role } = require('../middleware/auth');
const { pct } = require('./courses');

const PER_PAGE = 10;

// Instructors read progress only for students enrolled in their own courses
router.get('/instructor/report', role('instructor'), ah(async (req, res) => {
  const courses = await Course.find({ instructor: req.user.id }).sort({ createdAt: 1 });
  const empty = { courses: [], course: null, stats: { enrolled: 0, avgCompletion: 0, avgQuiz: null, attempted: 0 }, rows: [], total: 0, page: 1, pages: 1, perPage: PER_PAGE };
  if (!courses.length) return res.json(empty);

  const course = courses.find((c) => c.id === req.query.course) || courses[0];
  const total = await Lesson.countDocuments({ course: course._id });
  const ens = await Enrollment.find({ course: course._id }).populate('student', 'name email');
  const attempts = await Attempt.find({ course: course._id });

  const best = {};
  attempts.forEach((a) => { const k = String(a.student); best[k] = Math.max(best[k] ?? -1, a.percent); });

  const all = ens.filter((e) => e.student).map((e) => ({
    id: e.student.id, name: e.student.name, email: e.student.email,
    done: e.completedLessons.length, total, percent: pct(e.completedLessons.length, total),
    bestQuiz: best[e.student.id] ?? null, lastActive: e.lastActive
  })).sort((a, b) => new Date(b.lastActive) - new Date(a.lastActive));

  const scores = Object.values(best);
  const stats = {
    enrolled: all.length,
    avgCompletion: all.length ? Math.round(all.reduce((s, r) => s + r.percent, 0) / all.length) : 0,
    avgQuiz: scores.length ? Math.round(scores.reduce((s, v) => s + v, 0) / scores.length) : null,
    attempted: scores.length
  };

  const status = req.query.status;
  const rows = all.filter((r) =>
    status === 'completed' ? r.percent === 100 :
    status === 'progress' ? r.percent > 0 && r.percent < 100 :
    status === 'notstarted' ? r.percent === 0 : true);

  const pages = Math.max(1, Math.ceil(rows.length / PER_PAGE));
  const page = Math.min(pages, Math.max(1, parseInt(req.query.page, 10) || 1));
  res.json({
    courses: courses.map((c) => ({ id: c.id, title: c.title })),
    course: { id: course.id, title: course.title }, stats,
    rows: rows.slice((page - 1) * PER_PAGE, page * PER_PAGE),
    total: rows.length, page, pages, perPage: PER_PAGE
  });
}));

module.exports = router;
