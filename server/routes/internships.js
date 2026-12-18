const router = require('express').Router();
const Internship = require('../models/Internship');
const Application = require('../models/Application');
const Company = require('../models/Company');
const { protect, allow } = require('../middleware/auth');
const { normaliseSkills, rankInternships, learnNext, computeMatch } = require('../utils/skills');

router.use(protect);

const openFilter = () => ({ deadline: { $gte: new Date(new Date().setHours(0, 0, 0, 0)) } });

// GET /api/internships?q=&type=&location=   -> browse open listings (with match % for students)
router.get('/', async (req, res, next) => {
  try {
    const { q, type, location } = req.query;
    const filter = { ...openFilter() };
    if (type && ['Internship', 'Job'].includes(type)) filter.type = type;
    if (location) filter.location = new RegExp(String(location).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    if (q) {
      const rx = new RegExp(String(q).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      filter.$or = [{ title: rx }, { requiredSkills: rx }, { description: rx }];
    }

    // Only listings from verified companies are public
    const verified = await Company.find({ verified: true }).select('_id');
    filter.company = { $in: verified.map((c) => c._id) };

    let items = await Internship.find(filter).populate('company', 'name industry website').sort('deadline');

    if (req.user.role === 'student') {
      const applied = await Application.find({ student: req.user._id }).select('internship');
      const appliedIds = new Set(applied.map((a) => String(a.internship)));
      items = items.map((i) => ({
        ...i.toObject(),
        ...computeMatch(req.user.skills, i.requiredSkills),
        applied: appliedIds.has(String(i._id)),
      }));
    }
    res.json({ items });
  } catch (err) {
    next(err);
  }
});

// GET /api/internships/recommendations  -> ranked by match %, with skill gaps (student)
router.get('/recommendations', allow('student'), async (req, res, next) => {
  try {
    const verified = await Company.find({ verified: true }).select('_id');
    const jobs = await Internship.find({ ...openFilter(), company: { $in: verified.map((c) => c._id) } })
      .populate('company', 'name industry website');
    const applied = await Application.find({ student: req.user._id }).select('internship');
    const appliedIds = new Set(applied.map((a) => String(a.internship)));

    const ranked = rankInternships(req.user, jobs).map((j) => ({
      ...j,
      applied: appliedIds.has(String(j._id)),
    }));
    res.json({ items: ranked, learnNext: learnNext(ranked.slice(0, 10)) });
  } catch (err) {
    next(err);
  }
});

// GET /api/internships/mine  -> listings of the industry user's company
router.get('/mine', allow('industry'), async (req, res, next) => {
  try {
    const items = await Internship.find({ company: req.user.company }).sort('-createdAt');
    const counts = await Application.aggregate([
      { $match: { internship: { $in: items.map((i) => i._id) } } },
      { $group: { _id: '$internship', n: { $sum: 1 } } },
    ]);
    const map = new Map(counts.map((c) => [String(c._id), c.n]));
    res.json({ items: items.map((i) => ({ ...i.toObject(), applicants: map.get(String(i._id)) || 0 })) });
  } catch (err) {
    next(err);
  }
});

function readBody(body) {
  const requiredSkills = normaliseSkills(body.requiredSkills);
  const errors = [];
  if (!String(body.title || '').trim()) errors.push('Title is required.');
  if (requiredSkills.length === 0) errors.push('Add at least one required skill.');
  if (!body.deadline || isNaN(new Date(body.deadline))) errors.push('A valid deadline is required.');
  return {
    errors,
    data: {
      title: String(body.title || '').trim(),
      description: String(body.description || '').trim(),
      type: body.type === 'Job' ? 'Job' : 'Internship',
      requiredSkills,
      location: String(body.location || 'Remote').trim(),
      stipend: Math.max(0, Number(body.stipend) || 0),
      deadline: body.deadline,
    },
  };
}

// POST /api/internships  (verified industry users)
router.post('/', allow('industry'), async (req, res, next) => {
  try {
    const company = await Company.findById(req.user.company);
    if (!company?.verified)
      return res.status(403).json({ message: 'Your company is awaiting verification by the placement office.' });
    const { errors, data } = readBody(req.body);
    if (errors.length) return res.status(400).json({ message: errors.join(' ') });
    const item = await Internship.create({ ...data, company: company._id });
    res.status(201).json({ item });
  } catch (err) {
    next(err);
  }
});

// PUT /api/internships/:id
router.put('/:id', allow('industry'), async (req, res, next) => {
  try {
    const item = await Internship.findOne({ _id: req.params.id, company: req.user.company });
    if (!item) return res.status(404).json({ message: 'Listing not found.' });
    const { errors, data } = readBody(req.body);
    if (errors.length) return res.status(400).json({ message: errors.join(' ') });
    Object.assign(item, data);
    await item.save();
    res.json({ item });
  } catch (err) {
    next(err);
  }
});

// DELETE /api/internships/:id
router.delete('/:id', allow('industry', 'admin'), async (req, res, next) => {
  try {
    const filter = { _id: req.params.id };
    if (req.user.role === 'industry') filter.company = req.user.company;
    const item = await Internship.findOneAndDelete(filter);
    if (!item) return res.status(404).json({ message: 'Listing not found.' });
    await Application.deleteMany({ internship: item._id });
    res.json({ message: 'Listing removed.' });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
