/**
 * Logic layer: skill normalisation, match percentage and skill gap.
 *   Match % = matched skills / required skills x 100
 */
const ALIASES = {
  js: 'javascript',
  'java script': 'javascript',
  ts: 'typescript',
  reactjs: 'react',
  'react.js': 'react',
  node: 'node.js',
  nodejs: 'node.js',
  'node js': 'node.js',
  express: 'express.js',
  expressjs: 'express.js',
  mongo: 'mongodb',
  'mongo db': 'mongodb',
  postgres: 'postgresql',
  py: 'python',
  'c plus plus': 'c++',
  ml: 'machine learning',
  'tailwind': 'tailwind css',
  tailwindcss: 'tailwind css',
  html5: 'html',
  css3: 'css',
  k8s: 'kubernetes',
};

/** Lower-case key used for comparison only. */
function skillKey(skill) {
  const k = String(skill || '').trim().toLowerCase().replace(/\s+/g, ' ');
  return ALIASES[k] || k;
}

/** Trim, drop empties/overlong entries and remove duplicates (keeps first spelling). */
function normaliseSkills(list) {
  const input = Array.isArray(list) ? list : String(list || '').split(',');
  const seen = new Set();
  const out = [];
  for (const raw of input) {
    const display = String(raw || '').trim().replace(/\s+/g, ' ');
    if (!display || display.length > 40) continue;
    const key = skillKey(display);
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(display);
  }
  return out;
}

/** @returns {{matchPercent:number, matched:string[], missing:string[]}} */
function computeMatch(studentSkills, requiredSkills) {
  const required = normaliseSkills(requiredSkills);
  if (required.length === 0) return { matchPercent: 0, matched: [], missing: [] };

  const have = new Set(normaliseSkills(studentSkills).map(skillKey));
  const matched = required.filter((s) => have.has(skillKey(s)));
  const missing = required.filter((s) => !have.has(skillKey(s)));

  return {
    matchPercent: Math.round((matched.length / required.length) * 100),
    matched,
    missing,
  };
}

/** Rank internships by match % (desc), then by nearest deadline. */
function rankInternships(student, internships) {
  return internships
    .map((job) => {
      const obj = typeof job.toObject === 'function' ? job.toObject() : job;
      return { ...obj, ...computeMatch(student.skills, obj.requiredSkills) };
    })
    .sort(
      (a, b) =>
        b.matchPercent - a.matchPercent || new Date(a.deadline) - new Date(b.deadline)
    );
}

/** Most common missing skills across a ranked list = "what to learn next". */
function learnNext(ranked, limit = 5) {
  const counts = new Map();
  for (const job of ranked) {
    for (const s of job.missing) {
      const k = skillKey(s);
      const cur = counts.get(k) || { skill: s, count: 0 };
      cur.count += 1;
      counts.set(k, cur);
    }
  }
  return [...counts.values()].sort((a, b) => b.count - a.count).slice(0, limit);
}

/** Profile completeness (0-100) and placement eligibility. */
function readiness(user) {
  const checks = {
    degree: !!user.degree,
    skills: (user.skills || []).length >= 3,
    projects: (user.projects || []).length >= 1,
    resume: !!user.resumeUrl,
  };
  const done = Object.values(checks).filter(Boolean).length;
  const score = Math.round((done / 4) * 100);
  return { score, checks, eligible: score === 100 };
}

module.exports = { skillKey, normaliseSkills, computeMatch, rankInternships, learnNext, readiness };
