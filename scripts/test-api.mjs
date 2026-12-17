// Automated API tests against a locally running Worker (npm run dev:api).
// Usage: node scripts/test-api.mjs [baseUrl]
const BASE = process.argv[2] || 'http://127.0.0.1:8787';
let pass = 0, fail = 0;
const check = (name, cond, extra = '') => { if (cond) { pass++; console.log(`  ✓ ${name}`); } else { fail++; console.log(`  ✗ ${name} ${extra}`); } };
async function req(path, { method = 'GET', token, body } = {}) {
  const res = await fetch(`${BASE}${path}`, { method, headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) }, body: body ? JSON.stringify(body) : undefined });
  return { status: res.status, data: await res.json().catch(() => ({})) };
}
const uniq = Date.now();
console.log(`Testing ${BASE}`);
// health + meta
let r = await req('/api/health'); check('health ok', r.status === 200 && r.data.ok === true);
r = await req('/api/meta'); check('meta categories+stats+testimonials', r.data.categories?.length >= 6 && r.data.stats?.courses >= 8 && r.data.testimonials?.length > 0);
// course search/filter/pagination/sort
r = await req('/api/courses?limit=3&page=1'); check('courses pagination page1', r.data.data.length === 3 && r.data.total >= 8 && r.data.pages >= 3);
const p1 = r.data.data.map((c) => c.id);
r = await req('/api/courses?limit=3&page=2'); check('courses pagination page2 differs', r.data.data.length === 3 && !r.data.data.some((c) => p1.includes(c.id)));
r = await req('/api/courses?search=react'); check('course search', r.data.data.length >= 1 && r.data.data.every((c) => /react/i.test(c.title + c.subtitle + c.description)));
r = await req('/api/courses?category=design'); check('category filter', r.data.data.length >= 1 && r.data.data.every((c) => c.category_slug === 'design'));
r = await req('/api/courses?level=beginner&price=free'); check('level+free filter', r.data.data.length >= 1 && r.data.data.every((c) => c.level === 'beginner' && c.price === 0));
r = await req('/api/courses?sort=price_asc&limit=24'); check('sort price asc', r.data.data.every((c, i, a) => i === 0 || a[i - 1].price <= c.price));
// detail + instructors
r = await req('/api/courses/html-css-foundations'); check('course detail curriculum+reviews+quiz', r.data.data.lessons.length >= 5 && r.data.data.reviews.length >= 1 && r.data.data.quizzes.length >= 1 && !!r.data.data.instructor);
const course1 = r.data.data;
r = await req('/api/instructors'); check('instructors list', r.data.data.length >= 3);
r = await req(`/api/instructors/${r.data.data[0].id}`); check('instructor detail with courses', r.data.data.courses.length >= 1);
// auth validation + register/login
r = await req('/api/auth/register', { method: 'POST', body: { name: 'X', email: 'bad', password: 'short' } }); check('register validation 400', r.status === 400);
r = await req('/api/auth/register', { method: 'POST', body: { name: 'Test Student', email: `test${uniq}@learnloop.demo`, password: 'Test@1234' } });
check('register student 201 + token', r.status === 201 && !!r.data.token && r.data.user.role === 'student');
const student = r.data.token;
r = await req('/api/auth/register', { method: 'POST', body: { name: 'Dup', email: `test${uniq}@learnloop.demo`, password: 'Test@1234' } }); check('duplicate email 409', r.status === 409);
r = await req('/api/auth/login', { method: 'POST', body: { email: `test${uniq}@learnloop.demo`, password: 'wrong-pass' } }); check('wrong password 401', r.status === 401);
r = await req('/api/auth/login', { method: 'POST', body: { email: 'student@learnloop.demo', password: 'Student@123' } }); check('demo student login', r.status === 200 && r.data.user.role === 'student');
const demoStudent = r.data.token;
r = await req('/api/me/courses'); check('protected route 401 without token', r.status === 401);
r = await req('/api/auth/me', { token: student }); check('auth/me with token', r.status === 200 && r.data.user.email.includes('test'));
// enroll + learn + progress
r = await req('/api/learn/2', { token: student }); check('learn blocked before enroll 403', r.status === 403);
r = await req('/api/enrollments', { method: 'POST', token: student, body: { course_id: 1 } }); check('student enroll (free)', r.status === 201);
r = await req('/api/enrollments', { method: 'POST', token: student, body: { course_id: 1 } }); check('re-enroll idempotent', r.status === 200 && r.data.already_enrolled === true);
r = await req('/api/learn/1', { token: student }); check('learn page lessons', r.status === 200 && r.data.data.lessons.length >= 5);
const lessons = r.data.data.lessons;
r = await req(`/api/lessons/${lessons[0].id}/complete`, { method: 'POST', token: student, body: { completed: true } });
check('mark lesson complete + progress %', r.status === 200 && r.data.completed_lessons === 1 && r.data.progress_percent > 0 && r.data.progress_percent < 100);
for (const l of lessons.slice(1)) await req(`/api/lessons/${l.id}/complete`, { method: 'POST', token: student, body: { completed: true } });
r = await req('/api/me/courses', { token: student }); check('my courses 100% progress', r.data.data[0].progress_percent === 100);
r = await req('/api/certificate/1', { token: student }); check('demo certificate at 100%', r.status === 200 && r.data.data.demo === true && !!r.data.data.certificate_id);
r = await req('/api/certificate/2', { token: student }); check('certificate blocked when incomplete 403', r.status === 403);
r = await req('/api/me/certificates', { token: student }); check('certificates list', r.data.data.length === 1);
// quiz scoring
const quizId = course1.quizzes[0].id;
r = await req(`/api/quizzes/${quizId}`, { token: student });
check('quiz questions hide correct answers', r.status === 200 && r.data.data.questions.length >= 4 && r.data.data.questions.every((q) => q.correct_index === undefined));
const nq = r.data.data.questions.length;
r = await req(`/api/quizzes/${quizId}/attempt`, { method: 'POST', token: student, body: { answers: [0] } }); check('incomplete answers 400', r.status === 400);
// seeded correct answers for course 1 quiz: [1,2,1,1]
r = await req(`/api/quizzes/${quizId}/attempt`, { method: 'POST', token: student, body: { answers: [1, 2, 1, 1].slice(0, nq) } });
check('quiz attempt scored 100% pass', r.status === 201 && r.data.percent === 100 && r.data.passed === true && r.data.review.length === nq);
r = await req(`/api/quizzes/${quizId}/attempt`, { method: 'POST', token: student, body: { answers: new Array(nq).fill(0) } });
check('quiz attempt low score stored', r.status === 201 && r.data.percent < 100);
r = await req('/api/me/quiz-attempts', { token: student }); check('quiz results history', r.data.data.length >= 2);
// review
r = await req('/api/reviews', { method: 'POST', token: student, body: { course_id: 1, rating: 5, comment: 'Great course, learned a lot!' } }); check('enrolled student review', r.status === 201);
r = await req('/api/reviews', { method: 'POST', token: student, body: { course_id: 5, rating: 5, comment: 'Not enrolled here.' } }); check('review blocked when not enrolled 403', r.status === 403);
// instructor CRUD own + non-owner blocked
r = await req('/api/auth/login', { method: 'POST', body: { email: 'instructor@learnloop.demo', password: 'Instructor@123' } });
const instructor = r.data.token; check('demo instructor login', r.status === 200 && r.data.user.role === 'instructor');
r = await req('/api/auth/login', { method: 'POST', body: { email: 'bilal@learnloop.demo', password: 'Instructor@123' } });
const otherInstructor = r.data.token;
r = await req('/api/courses', { method: 'POST', token: student, body: { title: 'Student Course Attempt', category_id: 1, level: 'beginner', price: 0 } });
check('student cannot create course 403', r.status === 403);
r = await req('/api/courses', { method: 'POST', token: instructor, body: { title: `Test Course ${uniq}`, subtitle: 'temp', description: 'temp course', category_id: 1, level: 'beginner', price: 10, status: 'draft' } });
check('instructor creates own course', r.status === 201 && !!r.data.id);
const newCourseId = r.data.id;
r = await req(`/api/courses/${newCourseId}`, { method: 'PUT', token: otherInstructor, body: { title: 'Hijacked Title Here' } });
check('non-owner instructor edit blocked 403', r.status === 403);
r = await req(`/api/courses/${newCourseId}`, { method: 'DELETE', token: otherInstructor }); check('non-owner delete blocked 403', r.status === 403);
r = await req(`/api/courses/${newCourseId}/lessons`, { method: 'POST', token: instructor, body: { title: 'Intro lesson', content: 'hello', duration_minutes: 5 } });
check('instructor adds lesson', r.status === 201); const lessonId = r.data.id;
r = await req(`/api/lessons/${lessonId}`, { method: 'PUT', token: instructor, body: { title: 'Intro lesson updated', duration_minutes: 6 } }); check('instructor edits lesson', r.status === 200);
r = await req(`/api/courses/${newCourseId}/quizzes`, { method: 'POST', token: instructor, body: { title: 'Check quiz', pass_percent: 50 } });
check('instructor adds quiz', r.status === 201); const newQuizId = r.data.id;
r = await req(`/api/quizzes/${newQuizId}/questions`, { method: 'POST', token: instructor, body: { question: '2+2 = ?', options: ['3', '4'], correct_index: 1 } });
check('instructor adds question', r.status === 201); const qId = r.data.id;
r = await req(`/api/questions/${qId}`, { method: 'PUT', token: otherInstructor, body: { question: 'Hijack?', options: ['a', 'b'], correct_index: 0 } });
check('non-owner question edit blocked 403', r.status === 403);
r = await req(`/api/questions/${qId}`, { method: 'DELETE', token: instructor }); check('instructor deletes question', r.status === 200);
r = await req('/api/instructor/students?limit=5', { token: instructor }); check('instructor enrolled students view', r.status === 200 && Array.isArray(r.data.data));
r = await req(`/api/courses/${newCourseId}`, { method: 'DELETE', token: instructor }); check('instructor deletes own course', r.status === 200);
// admin
r = await req('/api/admin/stats', { token: student }); check('non-admin 403 on admin stats', r.status === 403);
r = await req('/api/admin/users', { token: instructor }); check('instructor 403 on admin users', r.status === 403);
r = await req('/api/auth/login', { method: 'POST', body: { email: 'admin@learnloop.demo', password: 'Admin@123' } });
const admin = r.data.token; check('demo admin login', r.status === 200 && r.data.user.role === 'admin');
r = await req('/api/admin/stats', { token: admin }); check('admin stats', r.status === 200 && r.data.stats.courses >= 8 && r.data.stats.users >= 8);
r = await req('/api/admin/users?search=test&limit=5', { token: admin }); check('admin user search/pagination', r.status === 200 && r.data.data.length >= 1);
const testUserId = r.data.data[0].id;
r = await req(`/api/admin/users/${testUserId}`, { method: 'PATCH', token: admin, body: { role: 'instructor' } }); check('admin changes user role', r.status === 200);
r = await req(`/api/admin/users/${testUserId}`, { method: 'PATCH', token: admin, body: { is_active: 0 } }); check('admin deactivates user', r.status === 200);
r = await req('/api/auth/login', { method: 'POST', body: { email: `test${uniq}@learnloop.demo`, password: 'Test@1234' } }); check('deactivated user cannot login 403', r.status === 403);
r = await req(`/api/admin/users/${testUserId}`, { method: 'DELETE', token: admin }); check('admin deletes user', r.status === 200);
r = await req('/api/admin/courses?limit=5', { token: admin }); check('admin all courses paginated', r.status === 200 && r.data.total >= 8);
r = await req('/api/admin/enrollments?limit=5', { token: admin }); check('admin enrollments view', r.status === 200 && r.data.data.length >= 1);
r = await req('/api/me/courses', { token: demoStudent }); check('demo student seeded enrollments+progress', r.data.data.length >= 3 && r.data.data.some((c) => c.progress_percent === 100));
console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
