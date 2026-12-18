const router = require('express').Router();
const Application = require('../models/Application');
const Internship = require('../models/Internship');
const { protect, allow } = require('../middleware/auth');
const { computeMatch, readiness } = require('../utils/skills');

router.use(protect);

// POST /api/applications { internshipId }  (student)
router.post('/', allow('student'), async (req, res, next) => {
  try {
    const job = await Internship.findById(req.body.internshipId).populate('company');
    if (!job || !job.company?.verified) return res.status(404).json({ message: 'Listing not found.' });
    if (new Date(job.deadline) < new Date(new Date().setHours(0, 0, 0, 0)))
      return res.status(400).json({ message: 'The deadline for this listing has passed.' });
    if (!readiness(req.user).checks.resume)
      return res.status(400).json({ message: 'Upload your resume in your profile before applying.' });

    const { matchPercent } = computeMatch(req.user.skills, job.requiredSkills);
    const application = await Application.create({
      student: req.user._id,
      internship: job._id,
      matchPercent,
    });
    res.status(201).json({ application });
  } catch (err) {
    if (err.code === 11000) return res.status(409).json({ message: 'You have already applied to this listing.' });
    next(err);
  }
});

// GET /api/applications/mine  (student)
router.get('/mine', allow('student'), async (req, res, next) => {
  try {
    const items = await Application.find({ student: req.user._id })
      .populate({ path: 'internship', populate: { path: 'company', select: 'name' } })
      .sort('-appliedOn');
    res.json({ items: items.filter((a) => a.internship) });
  } catch (err) {
    next(err);
  }
});

// GET /api/applications/company  (industry) -> applicants for the company's listings
router.get('/company', allow('industry'), async (req, res, next) => {
  try {
    const jobs = await Internship.find({ company: req.user.company }).select('_id');
    const items = await Application.find({ internship: { $in: jobs.map((j) => j._id) } })
      .populate('student', 'name email degree skills resumeUrl')
      .populate('internship', 'title requiredSkills')
      .sort('-matchPercent');
    res.json({
      items: items
        .filter((a) => a.student && a.internship)
        .map((a) => ({
          ...a.toObject(),
          missing: computeMatch(a.student.skills, a.internship.requiredSkills).missing,
        })),
    });
  } catch (err) {
    next(err);
  }
});

// PATCH /api/applications/:id/status { status }  (industry owner or admin)
router.patch('/:id/status', allow('industry', 'admin'), async (req, res, next) => {
  try {
    const { status } = req.body;
    if (!Application.STATUSES.includes(status))
      return res.status(400).json({ message: `Status must be one of: ${Application.STATUSES.join(', ')}.` });

    const app = await Application.findById(req.params.id).populate('internship', 'company');
    if (!app) return res.status(404).json({ message: 'Application not found.' });
    if (req.user.role === 'industry' && String(app.internship.company) !== String(req.user.company))
      return res.status(403).json({ message: 'This application belongs to another company.' });

    app.status = status;
    await app.save();
    res.json({ application: app });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
