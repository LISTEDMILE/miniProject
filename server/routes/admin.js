const router = require('express').Router();
const User = require('../models/User');
const Company = require('../models/Company');
const Internship = require('../models/Internship');
const Application = require('../models/Application');
const { protect, allow } = require('../middleware/auth');
const { readiness } = require('../utils/skills');

router.use(protect, allow('admin'));

// GET /api/admin/stats  -> numbers + chart data for the dashboard
router.get('/stats', async (req, res, next) => {
  try {
    const [students, companies, internships, applications] = await Promise.all([
      User.countDocuments({ role: 'student' }),
      Company.countDocuments(),
      Internship.countDocuments(),
      Application.countDocuments(),
    ]);

    const byStatusRaw = await Application.aggregate([{ $group: { _id: '$status', value: { $sum: 1 } } }]);
    const byStatus = Application.STATUSES.map((s) => ({
      name: s,
      value: byStatusRaw.find((r) => r._id === s)?.value || 0,
    }));

    const placementsByCompany = await Application.aggregate([
      { $match: { status: 'Selected' } },
      { $lookup: { from: 'internships', localField: 'internship', foreignField: '_id', as: 'job' } },
      { $unwind: '$job' },
      { $lookup: { from: 'companies', localField: 'job.company', foreignField: '_id', as: 'co' } },
      { $unwind: '$co' },
      { $group: { _id: '$co.name', placements: { $sum: 1 } } },
      { $sort: { placements: -1 } },
      { $limit: 8 },
      { $project: { _id: 0, name: '$_id', placements: 1 } },
    ]);

    const overTime = await Application.aggregate([
      { $group: { _id: { $dateToString: { format: '%Y-%m', date: '$appliedOn' } }, applications: { $sum: 1 } } },
      { $sort: { _id: 1 } },
      { $project: { _id: 0, month: '$_id', applications: 1 } },
    ]);

    const topSkills = await Internship.aggregate([
      { $unwind: '$requiredSkills' },
      { $group: { _id: { $toLower: '$requiredSkills' }, demand: { $sum: 1 } } },
      { $sort: { demand: -1 } },
      { $limit: 8 },
      { $project: { _id: 0, skill: '$_id', demand: 1 } },
    ]);

    const placedStudents = (await Application.distinct('student', { status: 'Selected' })).length;

    res.json({
      totals: {
        students,
        companies,
        internships,
        applications,
        placedStudents,
        placementRate: students ? Math.round((placedStudents / students) * 100) : 0,
        pendingCompanies: await Company.countDocuments({ verified: false }),
      },
      byStatus,
      placementsByCompany,
      overTime,
      topSkills,
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/admin/students  -> readiness, eligibility and outcomes per student
router.get('/students', async (req, res, next) => {
  try {
    const students = await User.find({ role: 'student' }).select('-passwordHash').sort('name');
    const apps = await Application.aggregate([
      {
        $group: {
          _id: '$student',
          applications: { $sum: 1 },
          selected: { $sum: { $cond: [{ $eq: ['$status', 'Selected'] }, 1, 0] } },
        },
      },
    ]);
    const map = new Map(apps.map((a) => [String(a._id), a]));
    res.json({
      items: students.map((s) => {
        const r = readiness(s);
        const a = map.get(String(s._id));
        return {
          _id: s._id,
          name: s.name,
          email: s.email,
          degree: s.degree,
          skills: s.skills,
          resumeUrl: s.resumeUrl,
          readiness: r.score,
          eligible: r.eligible,
          applications: a?.applications || 0,
          placed: (a?.selected || 0) > 0,
        };
      }),
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/admin/companies
router.get('/companies', async (req, res, next) => {
  try {
    res.json({ items: await Company.find().sort('-createdAt') });
  } catch (err) {
    next(err);
  }
});

// PATCH /api/admin/companies/:id/verify { verified }
router.patch('/companies/:id/verify', async (req, res, next) => {
  try {
    const company = await Company.findByIdAndUpdate(
      req.params.id,
      { verified: req.body.verified !== false },
      { new: true }
    );
    if (!company) return res.status(404).json({ message: 'Company not found.' });
    res.json({ company });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
