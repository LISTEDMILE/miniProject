const mongoose = require('mongoose');

const STATUSES = ['Applied', 'Shortlisted', 'Selected', 'Rejected'];

const applicationSchema = new mongoose.Schema(
  {
    student: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    internship: { type: mongoose.Schema.Types.ObjectId, ref: 'Internship', required: true },
    status: { type: String, enum: STATUSES, default: 'Applied' },
    matchPercent: { type: Number, min: 0, max: 100, default: 0 },
    appliedOn: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

// A student can apply to an internship only once
applicationSchema.index({ student: 1, internship: 1 }, { unique: true });

const Application = mongoose.model('Application', applicationSchema);
Application.STATUSES = STATUSES;
module.exports = Application;
