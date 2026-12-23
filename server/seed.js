require('dotenv').config();
const bcrypt = require('bcryptjs');
const User = require('./models/User');
const Course = require('./models/Course');
const Lesson = require('./models/Lesson');
const Quiz = require('./models/Quiz');
const Enrollment = require('./models/Enrollment');
const Attempt = require('./models/Attempt');

const PASSWORD = 'Demo@1234';
const ago = (h) => new Date(Date.now() - h * 36e5);

const body = (title, intro) => `<h1>${title}</h1><p>${intro}</p>` +
  `<h2>Key idea</h2><p>Small, deliberate choices add up. Focus on one idea at a time, apply it, and review the result.</p>` +
  `<h2>Try it</h2><ul><li>Pick one example from your own work.</li><li>Apply the idea from this lesson.</li><li>Compare before and after.</li></ul>`;

const SPACE = `<h1>Give your design room to breathe</h1>` +
  `<p>Whitespace isn't empty. It's how your design speaks clearly.</p>` +
  `<blockquote>Space is an active part of a composition, not what is left over.</blockquote>` +
  `<h2>Create rhythm, not clutter</h2>` +
  `<p>A consistent spacing scale makes a page feel connected. Use smaller gaps to show relationships and larger gaps to separate ideas. When everything competes for attention, nothing feels important.</p>` +
  `<h2>Put it into practice</h2><ol><li>Start with an 8 px spacing scale.</li><li>Group labels closely with the fields they describe.</li><li>Add breathing room around your primary action.</li></ol>` +
  `<p><b>A 2-minute challenge:</b> choose a crowded card. Remove one element, then increase the space around its most important message.</p>`;

const lessons = (list) => list.map(([t, m, intro], i) => ({ title: t, minutes: m, order: i, content: intro === 'SPACE' ? SPACE : body(t, intro) }));

async function seed() {
  const hash = await bcrypt.hash(PASSWORD, 10);
  const mk = (name, email, role) => User.create({ name, email, role, password: hash });

  const jordan = await mk('Jordan Lee', 'jordan@example.com', 'instructor');
  const sam = await mk('Sam Rivera', 'sam@example.com', 'instructor');
  const alex = await mk('Alex Morgan', 'alex@example.com', 'student');
  const named = [['Taylor Brooks', 'taylor'], ['Jamie Chen', 'jamie'], ['Casey Wilson', 'casey'], ['Riley Parker', 'riley'],
    ['Morgan Reed', 'morgan'], ['Drew Patel', 'drew'], ['Quinn Davis', 'quinn'], ['Avery Kim', 'avery'],
    ['Skyler Ortiz', 'skyler'], ['Reese Nguyen', 'reese'], ['Harper Cole', 'harper'], ['Rowan Blake', 'rowan']];
  const others = [];
  for (const [n, e] of named) others.push(await mk(n, `${e}@example.com`, 'student'));

  const c1 = await Course.create({
    title: 'Design fundamentals', description: 'Build a strong foundation in visual design.',
    about: 'Explore hierarchy, typography, color, and layout.',
    learn: ['Create clear visual hierarchies', 'Choose type and color with confidence', 'Build balanced, purposeful layouts'],
    category: 'Design', level: 'Beginner', theme: 0, published: true, instructor: jordan.id
  });
  const c2 = await Course.create({
    title: 'Accessible interfaces', description: 'Create experiences that work for everyone.',
    about: 'Learn how to design and build inclusive interfaces from the start.',
    learn: ['Apply WCAG basics', 'Design for keyboard and screen readers', 'Test with real assistive tools'],
    category: 'Design', level: 'Beginner', theme: 1, published: true, instructor: jordan.id
  });
  const c3 = await Course.create({
    title: 'Design systems essentials', description: 'Turn individual patterns into a shared language.',
    about: 'Build reusable components, tokens and documentation.',
    learn: ['Define design tokens', 'Document components'],
    category: 'Design', level: 'Intermediate', theme: 2, published: false, instructor: jordan.id
  });
  const c4 = await Course.create({
    title: 'Frontend foundations', description: 'Bring your ideas to life in the browser.',
    about: 'HTML, CSS and JavaScript from the ground up.',
    learn: ['Structure pages with HTML', 'Style responsive layouts with CSS', 'Add behaviour with JavaScript'],
    category: 'Development', level: 'Beginner', theme: 3, published: true, instructor: sam.id
  });

  const L1 = await Lesson.insertMany(lessons([
    ['Welcome to the course', 5, 'A quick tour of what you will learn and how this course works.'],
    ['The principles of design', 8, 'Contrast, repetition, alignment and proximity are the core of every good layout.'],
    ['Visual hierarchy', 12, 'Hierarchy tells the reader what to look at first, second and third.'],
    ['Working with type', 10, 'Typeface, size, weight and spacing shape how your message is read.'],
    ['Color with purpose', 9, 'Use color to guide attention and express meaning, not just decoration.'],
    ['Layout and composition', 12, 'Grids and balance bring order to complex content.'],
    ['Designing with space', 8, 'SPACE'],
    ['Putting it all together', 10, 'Combine everything you learned into one polished composition.']
  ]).map((l) => ({ ...l, course: c1.id })));
  const L2 = await Lesson.insertMany(lessons([
    ['Why accessibility matters', 6, 'Accessible design widens your audience and improves usability for everyone.'],
    ['Color and contrast', 8, 'Text needs enough contrast to be readable in all conditions.'],
    ['Keyboard navigation', 9, 'Every action must be possible without a mouse.'],
    ['Screen readers and semantics', 10, 'Semantic markup gives assistive technology the structure it needs.'],
    ['Accessible forms', 8, 'Labels, errors and hints make forms usable by everyone.'],
    ['Testing for accessibility', 7, 'Combine automated checks with manual testing.']
  ]).map((l) => ({ ...l, course: c2.id })));
  await Lesson.insertMany(lessons([
    ['What is a design system?', 6, 'A shared language of patterns, tokens and rules.'],
    ['Design tokens', 8, 'Tokens store color, spacing and type decisions in one place.'],
    ['Building components', 10, 'Reusable components keep products consistent.'],
    ['Documentation', 7, 'Good docs help teams adopt the system.']
  ]).map((l) => ({ ...l, course: c3.id })));
  await Lesson.insertMany(lessons([
    ['How the web works', 6, 'Browsers, servers and the request/response cycle.'],
    ['HTML structure', 8, 'Headings, lists, links and semantic elements.'],
    ['Styling with CSS', 9, 'Selectors, the cascade and the box model.'],
    ['Flexbox', 9, 'One-dimensional layouts made simple.'],
    ['CSS Grid', 10, 'Two-dimensional layouts for complex pages.'],
    ['Responsive design', 8, 'Media queries and fluid layouts.'],
    ['JavaScript basics', 12, 'Variables, functions and control flow.'],
    ['The DOM', 10, 'Select, change and create elements from JavaScript.'],
    ['Events', 8, 'React to clicks, typing and other user actions.'],
    ['Your first project', 15, 'Build a small interactive page from scratch.']
  ]).map((l) => ({ ...l, course: c4.id })));

  const q1 = await Quiz.create({
    course: c1.id, title: 'Design fundamentals check', timeLimit: 15, passingScore: 50, attemptsAllowed: 0,
    questions: [
      { text: 'Which principle helps the most important element stand out?', options: ['Visual hierarchy', 'Random placement', 'Equal emphasis', 'Decorative detail'], correctIndex: 0 },
      { text: 'What does whitespace improve?', options: ['Focus and readability', 'File size', 'Loading speed', 'Color depth'], correctIndex: 0 }
    ]
  });
  const q2 = await Quiz.create({
    course: c2.id, title: 'Accessibility basics', timeLimit: 10, passingScore: 50, attemptsAllowed: 0,
    questions: [
      { text: 'Which of these helps keyboard users most?', options: ['A visible focus style', 'Smaller buttons', 'Hover-only menus', 'Auto-playing video'], correctIndex: 0 },
      { text: 'Why should images have alt text?', options: ['Screen readers describe them', 'It makes them load faster', 'It changes their color', 'It is required for JPEGs'], correctIndex: 0 }
    ]
  });

  // Enrollments: Alex matches the student dashboard design (6/8 and 2/6)
  const enroll = (s, c, n, lessonsList, hoursAgo, createdHoursAgo = 24 * 20) =>
    Enrollment.create({
      student: s.id, course: c.id, completedLessons: lessonsList.slice(0, n).map((l) => l.id),
      lastActive: ago(hoursAgo), createdAt: ago(createdHoursAgo)
    });
  await enroll(alex, c1, 6, L1, 1);
  await enroll(alex, c2, 2, L2, 30);
  const prog = [8, 7, 4, 2, 5, 8, 3, 6, 1, 7, 4, 0];
  const when = [2, 26, 28, 24 * 17, 5, 50, 80, 100, 120, 30, 70, 200];
  for (let i = 0; i < others.length; i++)
    await enroll(others[i], c1, prog[i], L1, when[i], i < 8 ? 24 * (i % 6) + 5 : 24 * 20);
  await enroll(others[0], c4, 3, [], 40);

  const attempt = (s, q, c, score, hoursAgo) =>
    Attempt.create({ student: s.id, quiz: q.id, course: c.id, score, total: 100, percent: score, passed: score >= 50, answers: [0, 0], createdAt: ago(hoursAgo) });
  await attempt(alex, q1, c1, 100, 24 * 15 + 3);
  await attempt(alex, q2, c2, 50, 24 * 16 + 5);
  await attempt(others[0], q1, c1, 100, 40);
  await attempt(others[1], q1, c1, 100, 30);
  await attempt(others[2], q1, c1, 50, 29);
  for (const i of [4, 5, 6, 7, 9]) await attempt(others[i], q1, c1, i % 2 ? 100 : 50, 60 + i);
  await attempt(others[5], q1, c1, 100, 10);

  console.log('Seeded demo data. Demo logins (password ' + PASSWORD + '): jordan@example.com (instructor), alex@example.com (student)');
}

async function seedIfEmpty() {
  if ((await User.countDocuments()) === 0) await seed();
}

module.exports = { seedIfEmpty, seed };

// `npm run seed` -> wipe and re-seed
if (require.main === module) {
  const { connect } = require('./db');
  connect().then(async () => {
    await Promise.all([User, Course, Lesson, Quiz, Enrollment, Attempt].map((m) => m.deleteMany({})));
    await seed();
    process.exit(0);
  }).catch((e) => { console.error(e.message); process.exit(1); });
}
