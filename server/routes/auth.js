const router = require('express').Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Company = require('../models/Company');
const { protect } = require('../middleware/auth');

const sign = (user) =>
  jwt.sign({ id: user._id, role: user.role }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  });

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// POST /api/auth/register  (student or industry; admins are created by seed only)
router.post('/register', async (req, res, next) => {
  try {
    const { name, email, password, role = 'student', companyName, industry, website } = req.body;

    if (!name || !email || !password)
      return res.status(400).json({ message: 'Name, email and password are required.' });
    if (!EMAIL_RE.test(email)) return res.status(400).json({ message: 'Enter a valid email address.' });
    if (password.length < 8)
      return res.status(400).json({ message: 'Password must be at least 8 characters.' });
    if (!['student', 'industry'].includes(role))
      return res.status(400).json({ message: 'Role must be student or industry.' });
    if (await User.findOne({ email: email.toLowerCase() }))
      return res.status(409).json({ message: 'An account with this email already exists.' });

    let company = null;
    if (role === 'industry') {
      if (!companyName) return res.status(400).json({ message: 'Company name is required.' });
      if (await Company.findOne({ name: companyName.trim() }))
        return res.status(409).json({ message: 'A company with this name is already registered.' });
      company = await Company.create({
        name: companyName.trim(),
        industry,
        website,
        contactEmail: email,
      });
    }

    const user = await User.create({
      name,
      email,
      role,
      passwordHash: await bcrypt.hash(password, 10),
      company: company?._id || null,
    });

    res.status(201).json({ token: sign(user), user: user.toSafe() });
  } catch (err) {
    next(err);
  }
});

// POST /api/auth/login
router.post('/login', async (req, res, next) => {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email: String(email || '').toLowerCase() });
    const ok = user && (await bcrypt.compare(String(password || ''), user.passwordHash));
    if (!ok) return res.status(401).json({ message: 'Incorrect email or password.' });
    res.json({ token: sign(user), user: user.toSafe() });
  } catch (err) {
    next(err);
  }
});

// GET /api/auth/me
router.get('/me', protect, async (req, res) => {
  const user = await req.user.populate('company');
  res.json({ user: user.toSafe() });
});

module.exports = router;
