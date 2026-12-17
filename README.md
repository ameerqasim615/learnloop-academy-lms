# LearnLoop Academy — Online Learning LMS

Project 08 of a 10-website full-stack portfolio. A friendly online learning platform with
course catalogue, guided lessons, progress tracking, scored quizzes, demo certificates,
instructor studio and a complete admin dashboard — running entirely on **free** services
(Cloudflare Pages + Workers + D1 free tiers). No paid APIs, no credit card, no paid templates.

> Status: **live on free Cloudflare tiers.**
> - Website: https://learnloop-academy.pages.dev
> - API: https://learnloop-api.aq043518.workers.dev/api/health
> - Suggested repository name: `learnloop-academy-lms`

## Demo accounts (seed data, local/demo only)

| Role       | Email                      | Password       |
|------------|----------------------------|----------------|
| Admin      | admin@learnloop.demo       | Admin@123      |
| Instructor | instructor@learnloop.demo  | Instructor@123 |
| Student    | student@learnloop.demo     | Student@123    |

Extra seeded instructors: bilal@learnloop.demo, maya@learnloop.demo (same instructor password).
The demo student is enrolled in 3 courses, has completed HTML & CSS Foundations 100%
(certificate unlocked) and has a saved quiz attempt. Change passwords before any real use.

## Architecture

```
Browser (React SPA, Cloudflare Pages)
        │  fetch /api/*  (Bearer JWT)
        ▼
Cloudflare Worker (Hono, TypeScript REST API)
        │  parameterized SQL only
        ▼
Cloudflare D1 (SQLite) — users, categories, courses, lessons, enrollments,
  lesson_progress, quizzes, quiz_questions, quiz_attempts, reviews, activity_log
```

- **Frontend:** React 19 + TypeScript + Vite + Tailwind CSS v4 + Lucide icons, React Router.
  Bright indigo/violet + amber identity, rounded friendly cards, Sora/Plus Jakarta Sans.
- **Backend:** Cloudflare Workers + Hono. REST endpoints under `/api/*`.
- **Database:** Cloudflare D1 (SQLite), versioned migration + seed (6 categories, 10 courses,
  55 lessons, 10 quizzes / 40 questions, 14 enrollments, progress, 12 reviews).
- **Auth:** PBKDF2-SHA256 password hashing (100k iterations, per-user salt, WebCrypto),
  HMAC-SHA256 signed JWTs, role-based access control (`admin` / `instructor` / `student`),
  server-side authorization + ownership checks on every protected endpoint, input validation
  on client and server, rate limiting on auth endpoints, security headers.
  localStorage holds only the auth token — never data.
- **Images:** royalty-free Unsplash direct URLs with graceful gradient fallback.

## Folder structure

```
project-08-online-learning-lms/
├── frontend/                  # React + TypeScript + Vite + Tailwind
│   ├── src/
│   │   ├── components/        # Layout, CourseCard, CourseEditor, DashShell, UI kit
│   │   ├── context/           # Auth + toast provider
│   │   ├── lib/               # API client + types
│   │   └── pages/             # Home, Courses, CourseDetail, Instructors, Auth,
│   │                          # Dashboard, Learn, Quiz, Certificate, Instructor, Admin
│   ├── index.html             # SEO + Open Graph meta
│   └── vite.config.ts         # /api proxy to local Worker
├── worker/                    # Cloudflare Worker API (Hono)
│   ├── src/index.ts           # All REST endpoints, auth, RBAC
│   └── wrangler.toml          # Worker + D1 binding config
├── migrations/0001_init.sql   # Schema: 11 tables, FKs, checks, indexes
├── db/seed.sql                # Demo users, categories, courses, lessons, quizzes…
├── scripts/test-api.mjs       # 59 automated API checks
├── evidence/                  # Verification screenshots (desktop + mobile)
├── .env.example / worker/.dev.vars.example
└── package.json               # Convenience scripts
```

## Run locally (no Cloudflare account needed)

Requires Node.js 18+.

```bash
cd worker && npm install
cd ../frontend && npm install
cd ..
cp worker/.dev.vars.example worker/.dev.vars
npm run db:migrate:local
npm run db:seed:local
npm run dev:api    # terminal 1 — http://127.0.0.1:8787
npm run dev:web    # terminal 2 — http://127.0.0.1:5173
npm run test:api   # optional: 59 automated API checks against the local Worker
```

## Features

**Public**
- Homepage: hero search, live DB stats, categories, featured/popular courses, how-it-works,
  instructors, student testimonials from reviews
- Course catalogue: search, category/level/price filters, 6 sort orders, pagination — URL-synced
- Course detail: curriculum, instructor profile, reviews, quizzes, similar courses, enroll CTA
- Instructor directory + profile pages with their courses

**Students**
- Register (student or instructor) / login / logout, protected routes
- Enrollment with clearly-labelled **demo checkout** (no real payment, no card collected)
- Lesson viewer with demo video placeholder (or YouTube embed if a video URL is set),
  mark-complete, progress % everywhere
- Quizzes: answer, submit, server-side scoring, per-question review, results history
- Demo certificate page at 100% completion (printable), reviews for enrolled courses
- Dashboard: my courses + progress bars, quiz results, certificates

**Instructors**
- Studio overview stats; own-course CRUD (draft/published)
- Lessons CRUD, quizzes CRUD, questions CRUD (options + correct answer)
- Enrolled-students view with per-student progress, search + pagination
- Ownership enforced server-side: non-owners get 403

**Admin**
- Overview stats (users/students/instructors/courses/enrollments/quiz attempts/demo revenue),
  courses-by-category, recent activity log, category creation
- User management: search, role filter, role change, activate/deactivate, delete
- All courses CRUD + lessons/quizzes/questions management, featured flag
- Enrollments view with progress + removal; searchable paginated tables; responsive sidebar

## API summary

| Method | Endpoint | Access |
|---|---|---|
| POST | `/api/auth/register` · `/api/auth/login` · `/api/auth/logout` | Public / user |
| GET | `/api/health` · `/api/meta` | Public |
| GET | `/api/courses` (search/filter/sort/pagination) · `/api/courses/:slug` | Public |
| GET | `/api/instructors` · `/api/instructors/:id` | Public |
| POST | `/api/enrollments` · `/api/reviews` | User |
| GET | `/api/me/courses` · `/api/me/quiz-attempts` · `/api/me/certificates` | User |
| GET | `/api/learn/:courseId` · `/api/certificate/:courseId` | Enrolled |
| POST | `/api/lessons/:id/complete` | Enrolled |
| GET/POST | `/api/quizzes/:id` · `/api/quizzes/:id/attempt` | Enrolled |
| GET | `/api/instructor/stats` · `/api/instructor/courses` · `/api/instructor/students` | Instructor/Admin |
| POST/PUT/DELETE | `/api/courses[/:id]`, `/api/courses/:id/lessons`, `/api/lessons/:id` | Owner/Admin |
| POST/PUT/DELETE | `/api/courses/:id/quizzes`, `/api/quizzes/:id`, `/api/quizzes/:id/questions`, `/api/questions/:id` | Owner/Admin |
| GET | `/api/admin/stats` · `/api/admin/users` · `/api/admin/courses` · `/api/admin/enrollments` | Admin |
| PATCH/DELETE/POST | `/api/admin/users/:id`, `/api/admin/enrollments/:id`, `/api/admin/categories[/:id]` | Admin |

## Deploy free on Cloudflare (Pages + Workers + D1)

1. Free account at https://dash.cloudflare.com, `npm i -g wrangler`, `wrangler login`.
2. `cd worker && npx wrangler d1 create learnloop-db` → paste `database_id` into `wrangler.toml`.
3. `npx wrangler d1 migrations apply learnloop-db --remote`
   `npx wrangler d1 execute learnloop-db --remote --file=../db/seed.sql`
4. `npx wrangler secret put JWT_SECRET` (strong random value).
5. `npx wrangler deploy` → note the `https://learnloop-api.<you>.workers.dev` URL.
6. `cd ../frontend && VITE_API_URL=https://learnloop-api.<you>.workers.dev npm run build`
7. `npx wrangler pages deploy dist --project-name learnloop-academy`
   (`frontend/public/_redirects` already handles SPA deep links.)
8. Change demo passwords immediately after first login.

Live deployment for this portfolio was done through the Cloudflare API: D1 `learnloop-db`,
Worker `learnloop-api` (D1 binding + `JWT_SECRET` secret), Pages project `learnloop-academy`.

## Verification performed

- TypeScript typecheck (frontend + worker) and production build: pass.
- Local D1 migration + seed via Wrangler: pass (10 courses, 55 lessons, 10 quizzes).
- **59 automated API checks** (`scripts/test-api.mjs`) against the local Worker: health, meta,
  search/filter/sort/pagination, detail, instructors, register validation/duplicate, login,
  protected 401, enroll + idempotent re-enroll, lesson complete + progress, certificate
  gating, quiz scoring (answers hidden, incomplete 400, 100% pass, history), reviews,
  instructor course/lesson/quiz/question CRUD, non-owner 403s, student 403, admin
  stats/users role+deactivate+delete, non-admin 403, enrollments. **59 passed, 0 failed.**
- Screenshots (desktop 1440px, mobile 390px) in `evidence/`: home, courses, course detail,
  student dashboard, lesson viewer, instructor studio, admin — 0px horizontal overflow,
  0 page errors; login flows land on the correct dashboards.
- Live verification: frontend HTTP 200 (incl. `/courses` deep link), API `/api/health` ok,
  demo admin login on the live API returns an admin token, live course list returns 10 courses.
- Note: in the build sandbox, external Unsplash images were blocked by the network proxy, so
  screenshots show the graceful gradient fallback; the image URLs load normally in a browser.

## Known limitations (honest list)

- Checkout is a **demo** — no real payment gateway (by design, free stack); prices are
  display/demo-revenue only.
- Lessons use a clearly-labelled demo video placeholder unless an instructor sets a YouTube
  URL (then it embeds); no hosted video/file uploads to stay 100% free.
- Certificates are demo certificates, not accredited qualifications.
- No email sending (no free transactional email wired).
- JWTs are stateless (7-day expiry); logout clears the client token, no server revocation.
- Rate limiting is per-isolate in-memory — adequate for a demo, not a distributed limiter.
