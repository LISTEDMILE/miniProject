# Skill Mapping, Internships and Placement Portal (IPEC)

A MERN-stack portal that connects students, companies and placement officers. It maps each student's skills to internship requirements, shows a match percentage and skill gap, and gives the placement office a dashboard of applications and outcomes.

## Stack (as in the presentation)

| Layer | Technology |
|---|---|
| Frontend | React, Tailwind CSS, Recharts (Vite) |
| Backend | Node.js, Express REST API |
| Database | MongoDB, database `PlacementPortalDB` |
| Auth | JWT + bcrypt |
| Uploads | Multer (resumes saved to `server/uploads`) |
| Logic layer | Plain JavaScript in `server/utils/skills.js` |

## Run it

Requirements: Node 18+ and a running MongoDB (local or Atlas).

```bash
npm run install:all          # installs server and client
cp server/.env.example server/.env   # then set JWT_SECRET (and MONGO_URI if not local)
npm run seed                 # loads demo data (clears existing data)
npm run server               # API on http://localhost:5000
npm run client               # app on http://localhost:5173  (second terminal)
```

Demo logins (password `Password@123`):

| Role | Email |
|---|---|
| Admin / placement officer | admin@ipec.edu |
| Student | student1@ipec.edu ... student10@ipec.edu (student8-10 have incomplete profiles) |
| Industry (verified) | hr@technova.example, hr@cloudworks.example, ... |
| Industry (pending verification) | hr@greengrid.example |

## Slide-to-code map

| Slide | Where |
|---|---|
| Features 1: Login and registration | `routes/auth.js`, `AuthContext.jsx`, `Login.jsx`, `Register.jsx` |
| Features 2: Student profile | `routes/profile.js`, `StudentProfile.jsx` |
| Features 3: Internship listings | `routes/internships.js`, `Internships.jsx` |
| Features 4: Recommendations and skill gap | `utils/skills.js`, `Recommendations.jsx` |
| Features 5: Application tracking | `routes/applications.js`, `MyApplications.jsx`, `CompanyDashboard.jsx` |
| Features 6: Admin dashboard | `routes/admin.js`, `AdminDashboard.jsx` |
| Database | `server/models/` (users, companies, internships, applications) |
| Algorithm | `computeMatch`, `rankInternships`, `learnNext` in `utils/skills.js` |

## Algorithm

1. Validate and normalise skills (trim, case-insensitive, aliases such as `reactjs` = `React`, `nodejs` = `Node.js`).
2. Find skills common to student and job.
3. `Match % = matched / required x 100`.
4. Missing skills are the skill gap.
5. Rank internships by match % (ties: nearest deadline); the match is stored on the application.

Example from the slides: React, JavaScript, MongoDB vs React, JavaScript, MongoDB, Docker gives 75% and "learn Docker". It is covered by `npm test`.

## API summary

| Method and path | Role | Purpose |
|---|---|---|
| POST `/api/auth/register`, `/login`; GET `/me` | public / any | Accounts |
| GET, PUT `/api/profile`; POST `/api/profile/resume` | student | Profile and resume upload |
| GET `/api/internships` | any | Browse open listings (search, type, location); students also get match % |
| GET `/api/internships/recommendations` | student | Ranked listings, skill gaps, "learn next" |
| GET `/mine`, POST, PUT `/:id`, DELETE `/:id` under `/api/internships` | industry | Manage own listings |
| POST `/api/applications` | student | Apply (needs resume; one application per listing) |
| GET `/api/applications/mine` / `/company` | student / industry | Track applications / review applicants |
| PATCH `/api/applications/:id/status` | industry, admin | Applied, Shortlisted, Selected, Rejected |
| GET `/api/admin/stats`, `/students`, `/companies`; PATCH `/companies/:id/verify` | admin | Dashboard data and company verification |

## Rules built in

- Only admins can verify companies; listings from unverified companies are hidden and cannot be posted.
- Eligibility = degree + at least 3 skills + at least 1 project + resume uploaded. Students must have a resume to apply.
- Admin accounts cannot be self-registered; the seed script creates one.
- Resume uploads accept PDF/DOC/DOCX up to 2 MB.

## Future enhancements (from the slides)

AI resume parsing (Python or an LLM API) can feed `normaliseSkills`, and LLM-written learning roadmaps can be attached to the `missing` list returned by the recommendations endpoint. Notifications, interview scheduling and cloud deployment are not included in this version.
