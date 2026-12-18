const router = require('express').Router();
const fs = require('fs');
const path = require('path');
const { protect, allow } = require('../middleware/auth');
const upload = require('../middleware/upload');
const { normaliseSkills, readiness } = require('../utils/skills');

router.use(protect, allow('student'));

// GET /api/profile
router.get('/', (req, res) => {
  res.json({ user: req.user.toSafe(), readiness: readiness(req.user) });
});

// PUT /api/profile  { name, degree, skills[], projects[] }
router.put('/', async (req, res, next) => {
  try {
    const { name, degree, skills, projects } = req.body;
    const u = req.user;

    if (name !== undefined) u.name = String(name).trim() || u.name;
    if (degree !== undefined) u.degree = String(degree).trim();
    if (skills !== undefined) u.skills = normaliseSkills(skills).slice(0, 40);
    if (projects !== undefined) {
      u.projects = (Array.isArray(projects) ? projects : [])
        .filter((p) => p && String(p.title || '').trim())
        .slice(0, 15)
        .map((p) => ({
          title: String(p.title).trim(),
          description: String(p.description || '').trim(),
          link: String(p.link || '').trim(),
        }));
    }
    await u.save();
    res.json({ user: u.toSafe(), readiness: readiness(u) });
  } catch (err) {
    next(err);
  }
});

// POST /api/profile/resume  (multipart field: resume)
router.post('/resume', upload.single('resume'), async (req, res, next) => {
  try {
    if (!req.file) return res.status(400).json({ message: 'Choose a resume file to upload.' });
    const old = req.user.resumeUrl;
    req.user.resumeUrl = `/uploads/${req.file.filename}`;
    await req.user.save();
    if (old) fs.unlink(path.join(__dirname, '..', old), () => {});
    res.json({ user: req.user.toSafe(), readiness: readiness(req.user) });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
