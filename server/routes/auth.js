const router = require('express').Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const User = require('../models/User');
const ah = require('../middleware/ah');
const { auth } = require('../middleware/auth');

const sign = (u, remember) =>
  jwt.sign({ id: u.id }, process.env.JWT_SECRET, { expiresIn: remember ? '30d' : '1d' });
const strong = (p) => typeof p === 'string' && p.length >= 8 && /\d/.test(p) && /[^A-Za-z0-9]/.test(p);
const sha = (s) => crypto.createHash('sha256').update(s).digest('hex');

router.post('/register', ah(async (req, res) => {
  const { name, email, password, role } = req.body;
  if (!name?.trim() || !email?.trim()) return res.status(400).json({ message: 'Name and email are required' });
  if (!/^\S+@\S+\.\S+$/.test(email)) return res.status(400).json({ message: 'Enter a valid email address' });
  if (!strong(password)) return res.status(400).json({ message: 'Use 8+ characters with a number and a symbol' });
  if (!['student', 'instructor'].includes(role)) return res.status(400).json({ message: 'Choose Student or Instructor' });
  if (await User.exists({ email: email.toLowerCase().trim() }))
    return res.status(409).json({ message: 'An account with this email already exists' });
  const user = await User.create({
    name: name.trim(), email, role, password: await bcrypt.hash(password, 10)
  });
  res.status(201).json({ token: sign(user, true), user });
}));

router.post('/login', ah(async (req, res) => {
  const { email, password, remember } = req.body;
  const user = await User.findOne({ email: String(email || '').toLowerCase().trim() });
  if (!user || !(await bcrypt.compare(String(password || ''), user.password)))
    return res.status(401).json({ message: 'Incorrect email or password' });
  res.json({ token: sign(user, !!remember), user });
}));

router.get('/me', auth, (req, res) => res.json({ user: req.user }));

// Password recovery. No mail server is configured, so the reset link is printed
// in the server console (and returned to the browser outside production).
router.post('/forgot', ah(async (req, res) => {
  const user = await User.findOne({ email: String(req.body.email || '').toLowerCase().trim() });
  const out = { message: 'If that email is registered, a reset link is on its way.' };
  if (user) {
    const raw = crypto.randomBytes(24).toString('hex');
    user.resetHash = sha(raw);
    user.resetExpires = new Date(Date.now() + 60 * 60 * 1000);
    await user.save();
    const link = `/auth/reset-password/${raw}`;
    console.log(`[password reset] ${user.email} -> http://localhost:${process.env.PORT || 5000}${link}`);
    if (process.env.NODE_ENV !== 'production') out.devLink = link;
  }
  res.json(out);
}));

router.post('/reset', ah(async (req, res) => {
  const { token, password } = req.body;
  if (!strong(password)) return res.status(400).json({ message: 'Use 8+ characters with a number and a symbol' });
  const user = await User.findOne({ resetHash: sha(String(token || '')), resetExpires: { $gt: new Date() } });
  if (!user) return res.status(400).json({ message: 'This reset link is invalid or has expired' });
  user.password = await bcrypt.hash(password, 10);
  user.resetHash = undefined;
  user.resetExpires = undefined;
  await user.save();
  res.json({ message: 'Password updated. You can log in now.' });
}));

module.exports = router;
