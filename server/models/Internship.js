const mongoose = require('mongoose');

const internshipSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 120 },
    company: { type: mongoose.Schema.Types.ObjectId, ref: 'Company', required: true },
    description: { type: String, trim: true, default: '', maxlength: 2000 },
    type: { type: String, enum: ['Internship', 'Job'], default: 'Internship' },
    requiredSkills: { type: [String], validate: (v) => v.length > 0, required: true },
    location: { type: String, trim: true, default: 'Remote' },
    stipend: { type: Number, min: 0, default: 0 },
    deadline: { type: Date, required: true },
  },
  { timestamps: true }
);

internshipSchema.index({ company: 1 });
internshipSchema.index({ deadline: 1 });

module.exports = mongoose.model('Internship', internshipSchema);
