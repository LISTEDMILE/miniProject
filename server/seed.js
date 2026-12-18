/**
 * Demo data: 1 admin, 6 companies, 14 listings, 10 students, applications.
 * Run: npm run seed   (WARNING: clears existing data)
 */
require('dotenv').config();
const bcrypt = require('bcryptjs');
const mongoose = require('mongoose');
const connectDB = require('./config/db');
const User = require('./models/User');
const Company = require('./models/Company');
const Internship = require('./models/Internship');
const Application = require('./models/Application');
const { computeMatch } = require('./utils/skills');

const PASSWORD = 'Password@123';
const daysFromNow = (d) => new Date(Date.now() + d * 86400000);

const companies = [
  ['TechNova', 'Software', 'https://technova.example', true],
  ['CloudWorks', 'Cloud Services', 'https://cloudworks.example', true],
  ['DataSpring', 'Data & Analytics', 'https://dataspring.example', true],
  ['PixelForge', 'Design & Media', 'https://pixelforge.example', true],
  ['FinEdge', 'Fintech', 'https://finedge.example', true],
  ['GreenGrid', 'Energy', 'https://greengrid.example', false],
];

const listings = [
  ['MERN Stack Intern', 0, ['React', 'JavaScript', 'MongoDB', 'Node.js', 'Express.js'], 'Remote', 15000],
  ['Frontend Developer Intern', 0, ['React', 'JavaScript', 'Tailwind CSS', 'HTML', 'CSS'], 'Noida', 12000],
  ['DevOps Intern', 1, ['Docker', 'Linux', 'Git', 'AWS'], 'Bengaluru', 18000],
  ['Backend Engineer (Job)', 1, ['Node.js', 'MongoDB', 'Docker', 'REST'], 'Gurugram', 0, 'Job'],
  ['Cloud Support Intern', 1, ['AWS', 'Linux', 'Networking'], 'Remote', 10000],
  ['Data Analyst Intern', 2, ['Python', 'SQL', 'Excel', 'Power BI'], 'Delhi', 14000],
  ['Machine Learning Intern', 2, ['Python', 'Machine Learning', 'Pandas', 'NumPy'], 'Remote', 20000],
  ['Data Engineer (Job)', 2, ['Python', 'SQL', 'Spark', 'Docker'], 'Hyderabad', 0, 'Job'],
  ['UI/UX Design Intern', 3, ['Figma', 'CSS', 'HTML', 'User Research'], 'Remote', 9000],
  ['Web Developer Intern', 3, ['HTML', 'CSS', 'JavaScript', 'React'], 'Pune', 11000],
  ['Full Stack Developer (Job)', 4, ['React', 'Node.js', 'MongoDB', 'TypeScript', 'Docker'], 'Mumbai', 0, 'Job'],
  ['Java Backend Intern', 4, ['Java', 'Spring Boot', 'SQL', 'Git'], 'Noida', 16000],
  ['QA Automation Intern', 0, ['JavaScript', 'Selenium', 'Git', 'Testing'], 'Remote', 8000],
  ['Mobile App Intern', 3, ['React Native', 'JavaScript', 'Git'], 'Remote', 12000],
];

const students = [
  ['Aarav Sharma', ['React', 'JavaScript', 'MongoDB', 'Node.js', 'Express.js', 'Git'], true],
  ['Diya Verma', ['HTML', 'CSS', 'JavaScript', 'React', 'Tailwind CSS'], true],
  ['Rohan Gupta', ['Python', 'SQL', 'Excel', 'Pandas', 'NumPy'], true],
  ['Isha Singh', ['Python', 'Machine Learning', 'Pandas', 'NumPy', 'SQL'], true],
  ['Kabir Mehta', ['Java', 'Spring Boot', 'SQL', 'Git'], true],
  ['Meera Nair', ['Figma', 'HTML', 'CSS', 'User Research'], true],
  ['Vikram Rao', ['Docker', 'Linux', 'Git', 'AWS'], true],
  ['Ananya Joshi', ['React', 'JavaScript'], false],
  ['Tanvi Kapoor', ['C++', 'Git'], false],
  ['Yash Malhotra', [], false],
];

(async () => {
  await connectDB();
  await Promise.all([User.deleteMany(), Company.deleteMany(), Internship.deleteMany(), Application.deleteMany()]);
  const passwordHash = await bcrypt.hash(PASSWORD, 10);

  await User.create({ name: 'Placement Officer', email: 'admin@ipec.edu', passwordHash, role: 'admin' });

  const cos = await Company.insertMany(
    companies.map(([name, industry, website, verified]) => ({
      name, industry, website, verified, contactEmail: `hr@${name.toLowerCase()}.example`,
    }))
  );
  for (const c of cos)
    await User.create({
      name: `${c.name} HR`, email: c.contactEmail, passwordHash, role: 'industry', company: c._id,
    });

  const jobs = await Internship.insertMany(
    listings.map(([title, ci, requiredSkills, location, stipend, type = 'Internship'], i) => ({
      title, company: cos[ci]._id, requiredSkills, location, stipend, type,
      description: `${title} at ${cos[ci].name}. You will work with ${requiredSkills.slice(0, 3).join(', ')} on real projects.`,
      deadline: daysFromNow(10 + i * 4),
    }))
  );

  const studs = [];
  for (const [i, [name, skills, complete]] of students.entries())
    studs.push(
      await User.create({
        name,
        email: `student${i + 1}@ipec.edu`,
        passwordHash,
        role: 'student',
        degree: complete || i === 7 ? 'B.Tech Computer Science' : '',
        skills,
        projects: complete ? [{ title: 'Capstone project', description: 'Team project built in semester 6.' }] : [],
        resumeUrl: complete ? '/uploads/sample-resume.pdf' : '',
      })
    );

  // Applications for the students with complete profiles
  const statuses = ['Applied', 'Applied', 'Shortlisted', 'Selected', 'Rejected'];
  let n = 0;
  for (const s of studs.filter((x) => x.resumeUrl)) {
    const ranked = jobs
      .filter((j) => cos.find((c) => String(c._id) === String(j.company)).verified)
      .map((j) => ({ j, m: computeMatch(s.skills, j.requiredSkills).matchPercent }))
      .sort((a, b) => b.m - a.m)
      .slice(0, 3);
    for (const { j, m } of ranked) {
      await Application.create({
        student: s._id, internship: j._id, matchPercent: m,
        status: m >= 60 ? statuses[n++ % statuses.length] : 'Applied',
        appliedOn: daysFromNow(-Math.floor(Math.random() * 75)),
      });
    }
  }

  console.log('Seeded. All demo accounts use password:', PASSWORD);
  console.log('  Admin    : admin@ipec.edu');
  console.log('  Student  : student1@ipec.edu ... student10@ipec.edu');
  console.log('  Industry : hr@technova.example (verified), hr@greengrid.example (pending verification)');
  await mongoose.disconnect();
})().catch((e) => { console.error(e); process.exit(1); });
