const router = require('express').Router();
const sanitize = require('sanitize-html');
const Course = require('../models/Course');
const Lesson = require('../models/Lesson');
const Quiz = require('../models/Quiz');
const Enrollment = require('../models/Enrollment');
const Attempt = require('../models/Attempt');
const ah = require('../middleware/ah');
const { role } = require('../middleware/auth');

const clean = (html) => sanitize(html || '', {
  allowedTags: ['h1', 'h2', 'h3', 'p', 'div', 'span', 'br', 'b', 'strong', 'i', 'em', 'u', 'ul', 'ol', 'li', 'a', 'blockquote', 'code', 'pre'],
  allowedAttributes: { a: ['href', 'target', 'rel'] },
  allowedSchemes: ['http', 'https', 'mailto'],
  transformTags: { a: sanitize.simpleTransform('a', { target: '_blank', rel: 'noopener noreferrer' }) }
});

async function lessonCounts(ids) {
  const rows = await Lesson.aggregate([
    { $match: { course: { $in: ids } } },
    { $group: { _id: '$course', n: { $sum: 1 } } }
  ]);
  return Object.fromEntries(rows.map((r) => [String(r._id), r.n]));
}
const pct = (done, total) => (total ? Math.min(100, Math.round((done * 100) / total)) : 0);

// Only the owning instructor may change a course (BR-02)
const own = ah(async (req, res, next) => {
  const course = await Course.findById(req.params.id);
  if (!course) return res.status(404).json({ message: 'Course not found' });
  if (String(course.instructor) !== String(req.user.id))
    return res.status(403).json({ message: 'Only the course owner can do this' });
  req.course = course;
  next();
});
const ownLesson = ah(async (req, res, next) => {
  const lesson = await Lesson.findById(req.params.lid);
  if (!lesson) return res.status(404).json({ message: 'Lesson not found' });
  const course = await Course.findById(lesson.course);
  if (!course || String(course.instructor) !== String(req.user.id))
    return res.status(403).json({ message: 'Only the course owner can do this' });
  req.lesson = lesson;
  req.course = course;
  next();
});

/* ---------------- Courses ---------------- */

// Student catalog: published courses only
router.get('/courses', ah(async (req, res) => {
  const { q, category, level } = req.query;
  const f = { published: true };
  if (category && category !== 'all') f.category = category;
  if (level && level !== 'any') f.level = level;
  if (q) {
    const rx = new RegExp(String(q).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    f.$or = [{ title: rx }, { description: rx }, { category: rx }];
  }
  const courses = await Course.find(f).populate('instructor', 'name').sort({ createdAt: 1 });
  const lc = await lessonCounts(courses.map((c) => c._id));
  const ens = req.user.role === 'student' ? await Enrollment.find({ student: req.user.id }) : [];
  res.json(courses.map((c) => {
    const e = ens.find((x) => String(x.course) === c.id);
    return {
      ...c.toJSON(), instructor: undefined, instructorName: c.instructor?.name,
      lessonCount: lc[c.id] || 0, enrolled: !!e, completed: e ? e.completedLessons.length : 0
    };
  }));
}));

// Instructor dashboard
router.get('/courses/mine', role('instructor'), ah(async (req, res) => {
  const courses = await Course.find({ instructor: req.user.id }).sort({ createdAt: 1 });
  const ids = courses.map((c) => c._id);
  const lc = await lessonCounts(ids);
  const ens = await Enrollment.find({ course: { $in: ids } });
  const week = new Date(Date.now() - 7 * 864e5);
  const quizzesSubmitted = await Attempt.countDocuments({ course: { $in: ids }, createdAt: { $gte: week } });
  const list = courses.map((c) => ({
    ...c.toJSON(), lessonCount: lc[c.id] || 0,
    studentCount: ens.filter((e) => String(e.course) === c.id).length
  }));
  const avg = ens.length
    ? Math.round(ens.reduce((s, e) => s + pct(e.completedLessons.length, lc[String(e.course)] || 0), 0) / ens.length)
    : 0;
  res.json({
    stats: {
      total: list.length, published: list.filter((c) => c.published).length,
      students: new Set(ens.map((e) => String(e.student))).size, avgCompletion: avg,
      newEnrollments: ens.filter((e) => e.createdAt >= week).length, quizzesSubmitted
    },
    courses: list
  });
}));

router.post('/courses', role('instructor'), ah(async (req, res) => {
  const b = req.body;
  if (!b.title?.trim()) return res.status(400).json({ message: 'Course title is required' });
  const course = await Course.create({
    title: b.title, description: b.description, about: b.about,
    learn: (b.learn || []).map(String).filter(Boolean), category: b.category, level: b.level,
    theme: b.theme, published: false, instructor: req.user.id
  });
  res.status(201).json(course);
}));

router.get('/courses/:id', role('instructor'), own, ah(async (req, res) => {
  const [lessonCount, hasQuiz] = await Promise.all([
    Lesson.countDocuments({ course: req.course._id }),
    Quiz.exists({ course: req.course._id })
  ]);
  res.json({ ...req.course.toJSON(), lessonCount, hasQuiz: !!hasQuiz });
}));

router.put('/courses/:id', role('instructor'), own, ah(async (req, res) => {
  const b = req.body;
  const c = req.course;
  for (const k of ['title', 'description', 'about', 'category', 'level', 'theme']) {
    if (b[k] !== undefined) c[k] = typeof b[k] === 'string' ? b[k].trim() : b[k];
  }
  if (Array.isArray(b.learn)) c.learn = b.learn.map((s) => String(s).trim()).filter(Boolean);
  if (!c.title) return res.status(400).json({ message: 'Course title is required' });
  if (b.published !== undefined) {
    if (b.published) {
      const n = await Lesson.countDocuments({ course: c._id });
      if (!c.title || !c.description || !c.about || n < 1)
        return res.status(400).json({ message: 'Complete the course information and add at least one lesson before publishing' });
    }
    c.published = !!b.published;
  }
  await c.save();
  res.json(c);
}));

router.delete('/courses/:id', role('instructor'), own, ah(async (req, res) => {
  const id = req.course._id;
  await Promise.all([
    Lesson.deleteMany({ course: id }), Quiz.deleteMany({ course: id }),
    Enrollment.deleteMany({ course: id }), Attempt.deleteMany({ course: id }), req.course.deleteOne()
  ]);
  res.json({ ok: true });
}));

/* ---------------- Lessons (instructor) ---------------- */

router.get('/courses/:id/lessons', role('instructor'), own, ah(async (req, res) => {
  res.json(await Lesson.find({ course: req.course._id }).sort({ order: 1 }));
}));

router.post('/courses/:id/lessons', role('instructor'), own, ah(async (req, res) => {
  const { title, minutes, content } = req.body;
  if (!title?.trim()) return res.status(400).json({ message: 'Lesson title is required' });
  const order = await Lesson.countDocuments({ course: req.course._id });
  const lesson = await Lesson.create({
    course: req.course._id, title, minutes: Number(minutes) || 5, content: clean(content), order
  });
  res.status(201).json(lesson);
}));

router.put('/courses/:id/lessons-order', role('instructor'), own, ah(async (req, res) => {
  const ids = Array.isArray(req.body.ids) ? req.body.ids : [];
  await Promise.all(ids.map((lid, i) =>
    Lesson.updateOne({ _id: lid, course: req.course._id }, { order: i })));
  res.json(await Lesson.find({ course: req.course._id }).sort({ order: 1 }));
}));

router.put('/lessons/:lid', role('instructor'), ownLesson, ah(async (req, res) => {
  const { title, minutes, content } = req.body;
  if (title !== undefined) {
    if (!title.trim()) return res.status(400).json({ message: 'Lesson title is required' });
    req.lesson.title = title;
  }
  if (minutes !== undefined) req.lesson.minutes = Number(minutes) || 5;
  if (content !== undefined) req.lesson.content = clean(content);
  await req.lesson.save();
  res.json(req.lesson);
}));

router.delete('/lessons/:lid', role('instructor'), ownLesson, ah(async (req, res) => {
  const { _id, course } = req.lesson;
  await req.lesson.deleteOne();
  await Enrollment.updateMany({ course }, { $pull: { completedLessons: _id } });
  const rest = await Lesson.find({ course }).sort({ order: 1 });
  await Promise.all(rest.map((l, i) => Lesson.updateOne({ _id: l._id }, { order: i })));
  res.json({ ok: true });
}));

/* ---------------- Quiz authoring (instructor) ---------------- */

router.get('/courses/:id/quiz', role('instructor'), own, ah(async (req, res) => {
  res.json((await Quiz.findOne({ course: req.course._id })) || null);
}));

router.put('/courses/:id/quiz', role('instructor'), own, ah(async (req, res) => {
  const { title, timeLimit, passingScore, attemptsAllowed, questions } = req.body;
  if (!title?.trim()) return res.status(400).json({ message: 'Quiz title is required' });
  if (!Array.isArray(questions) || !questions.length)
    return res.status(400).json({ message: 'Add at least one question' });
  const qs = [];
  for (const [i, q] of questions.entries()) {
    const options = (q.options || []).map((o) => String(o).trim());
    if (!q.text?.trim()) return res.status(400).json({ message: `Question ${i + 1} needs text` });
    if (options.length < 2 || options.some((o) => !o))
      return res.status(400).json({ message: `Question ${i + 1}: fill in every option` });
    if (!Number.isInteger(q.correctIndex) || q.correctIndex < 0 || q.correctIndex >= options.length)
      return res.status(400).json({ message: `Question ${i + 1}: select the correct answer` });
    qs.push({ text: q.text, options, correctIndex: q.correctIndex });
  }
  const quiz = await Quiz.findOneAndUpdate(
    { course: req.course._id },
    {
      title, timeLimit: Number(timeLimit) || 15, passingScore: Math.min(100, Math.max(0, Number(passingScore) || 0)),
      attemptsAllowed: Math.max(0, Number(attemptsAllowed) || 0), questions: qs
    },
    { upsert: true, new: true, runValidators: true, setDefaultsOnInsert: true }
  );
  res.json(quiz);
}));

/* ---------------- Learning (student, or owner preview) ---------------- */

router.get('/courses/:id/learn', ah(async (req, res) => {
  const c = await Course.findById(req.params.id).populate('instructor', 'name');
  if (!c) return res.status(404).json({ message: 'Course not found' });
  const isOwner = c.instructor.id === req.user.id;
  let enrollment = null;
  if (!isOwner) {
    if (req.user.role !== 'student' || !c.published)
      return res.status(403).json({ message: 'This course is not available' });
    enrollment = await Enrollment.findOne({ student: req.user.id, course: c._id });
    if (!enrollment) return res.status(403).json({ message: 'Enroll in this course to open its lessons' });
  }
  const [lessons, hasQuiz] = await Promise.all([
    Lesson.find({ course: c._id }).sort({ order: 1 }), Quiz.exists({ course: c._id })
  ]);
  res.json({
    course: { id: c.id, title: c.title, category: c.category, level: c.level, instructorName: c.instructor.name },
    lessons, completed: enrollment ? enrollment.completedLessons.map(String) : [],
    hasQuiz: !!hasQuiz, preview: isOwner
  });
}));

/* ---------------- Quiz attempts (student) ---------------- */

async function enrolledQuiz(req, res) {
  const quiz = await Quiz.findOne({ course: req.params.id });
  if (!quiz) { res.status(404).json({ message: 'This course has no quiz yet' }); return null; }
  const en = await Enrollment.findOne({ student: req.user.id, course: req.params.id });
  if (!en) { res.status(403).json({ message: 'Enroll in this course first' }); return null; }
  return { quiz, en };
}

// Correct answers are never sent before submission (NFR-15)
router.get('/courses/:id/quiz/take', role('student'), ah(async (req, res) => {
  const found = await enrolledQuiz(req, res);
  if (!found) return;
  const { quiz } = found;
  const used = await Attempt.countDocuments({ student: req.user.id, quiz: quiz._id });
  res.json({
    id: quiz.id, title: quiz.title, timeLimit: quiz.timeLimit, passingScore: quiz.passingScore,
    attemptsAllowed: quiz.attemptsAllowed, used, pointsEach: Math.round(100 / quiz.questions.length),
    questions: quiz.questions.map((q) => ({ text: q.text, options: q.options }))
  });
}));

router.post('/courses/:id/quiz/submit', role('student'), ah(async (req, res) => {
  const found = await enrolledQuiz(req, res);
  if (!found) return;
  const { quiz, en } = found;
  const used = await Attempt.countDocuments({ student: req.user.id, quiz: quiz._id });
  if (quiz.attemptsAllowed > 0 && used >= quiz.attemptsAllowed)
    return res.status(403).json({ message: 'You have used all attempts for this quiz' });
  const answers = Array.isArray(req.body.answers) ? req.body.answers : [];
  let correct = 0;
  const review = quiz.questions.map((q, i) => {
    const mine = Number.isInteger(answers[i]) ? answers[i] : null;   // unanswered = 0 points
    const ok = mine === q.correctIndex;
    if (ok) correct++;
    return { question: q.text, options: q.options, yourIndex: mine, correctIndex: q.correctIndex, correct: ok };
  });
  const score = Math.round((correct * 100) / quiz.questions.length);
  const passed = score >= quiz.passingScore;
  await Attempt.create({
    student: req.user.id, quiz: quiz._id, course: quiz.course, score, total: 100, percent: score,
    passed, answers: review.map((r) => r.yourIndex ?? -1)
  });
  await Enrollment.updateOne({ _id: en._id }, { lastActive: new Date() });
  res.json({ score, total: 100, passed, passingScore: quiz.passingScore, correct, count: quiz.questions.length, review });
}));

module.exports = router;
module.exports.lessonCounts = lessonCounts;
module.exports.pct = pct;
