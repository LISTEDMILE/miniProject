const test = require('node:test');
const assert = require('node:assert/strict');
const { computeMatch, normaliseSkills, rankInternships, learnNext, readiness } = require('../utils/skills');

test('slide example: 3 of 4 skills = 75% and Docker is the gap', () => {
  const r = computeMatch(['React', 'JavaScript', 'MongoDB'], ['React', 'JavaScript', 'MongoDB', 'Docker']);
  assert.equal(r.matchPercent, 75);
  assert.deepEqual(r.missing, ['Docker']);
});

test('normalisation handles case, aliases and duplicates', () => {
  assert.deepEqual(normaliseSkills(['React', 'react ', 'ReactJS', '', 'JS', 'javascript']), ['React', 'JS']);
  const r = computeMatch(['reactjs', 'nodejs'], ['React', 'Node.js']);
  assert.equal(r.matchPercent, 100);
});

test('no required skills gives 0%', () => {
  assert.equal(computeMatch(['React'], []).matchPercent, 0);
});

test('ranking orders by match % and learnNext counts gaps', () => {
  const jobs = [
    { title: 'A', requiredSkills: ['React', 'Docker'], deadline: '2030-01-01' },
    { title: 'B', requiredSkills: ['React'], deadline: '2030-01-01' },
    { title: 'C', requiredSkills: ['Go', 'Docker'], deadline: '2030-01-01' },
  ];
  const ranked = rankInternships({ skills: ['React'] }, jobs);
  assert.deepEqual(ranked.map((j) => j.title), ['B', 'A', 'C']);
  assert.equal(learnNext(ranked)[0].skill, 'Docker');
});

test('readiness needs degree, 3 skills, a project and a resume', () => {
  assert.equal(readiness({}).eligible, false);
  const full = { degree: 'B.Tech', skills: ['a', 'b', 'c'], projects: [{}], resumeUrl: '/x.pdf' };
  assert.equal(readiness(full).eligible, true);
});
