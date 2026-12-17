import { Hono } from 'hono';
import { cors } from 'hono/cors';

type Env = { DB: D1Database; JWT_SECRET?: string };
type Role = 'admin' | 'instructor' | 'student';
type AuthUser = { id: number; name: string; email: string; role: Role };
type Vars = { user?: AuthUser };
const app = new Hono<{ Bindings: Env; Variables: Vars }>();

app.use('*', cors({ origin: (o) => o ?? '*', allowMethods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'], allowHeaders: ['Content-Type', 'Authorization'] }));
app.use('*', async (c, next) => { await next(); c.header('X-Content-Type-Options', 'nosniff'); c.header('X-Frame-Options', 'DENY'); c.header('Referrer-Policy', 'strict-origin-when-cross-origin'); });

/* crypto: PBKDF2 + HMAC JWT via WebCrypto */
const enc = new TextEncoder();
const b64 = (buf: ArrayBuffer | Uint8Array) => btoa(String.fromCharCode(...new Uint8Array(buf as ArrayBuffer)));
const unb64 = (s: string) => Uint8Array.from(atob(s), (ch) => ch.charCodeAt(0));
const b64url = (s: string) => btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const unb64url = (s: string) => atob(s.replace(/-/g, '+').replace(/_/g, '/'));
async function hashPassword(pw: string) {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const key = await crypto.subtle.importKey('raw', enc.encode(pw), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', salt, iterations: 100_000, hash: 'SHA-256' }, key, 256);
  return `pbkdf2$100000$${b64(salt)}$${b64(bits)}`;
}
async function verifyPassword(pw: string, stored: string) {
  const p = stored.split('$'); if (p.length !== 4 || p[0] !== 'pbkdf2') return false;
  const key = await crypto.subtle.importKey('raw', enc.encode(pw), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', salt: unb64(p[2]), iterations: parseInt(p[1], 10), hash: 'SHA-256' }, key, 256);
  const exp = unb64(p[3]); const act = new Uint8Array(bits);
  if (exp.length !== act.length) return false;
  let d = 0; for (let i = 0; i < exp.length; i++) d |= exp[i] ^ act[i];
  return d === 0;
}
async function signToken(u: AuthUser, secret: string) {
  const h = b64url(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const pl = b64url(JSON.stringify({ sub: u.id, name: u.name, email: u.email, role: u.role, exp: Math.floor(Date.now() / 1000) + 7 * 24 * 3600 }));
  const key = await crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const sig = await crypto.subtle.sign('HMAC', key, enc.encode(`${h}.${pl}`));
  return `${h}.${pl}.${b64(sig).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')}`;
}
async function verifyToken(token: string, secret: string): Promise<AuthUser | null> {
  const p = token.split('.'); if (p.length !== 3) return null;
  try {
    const key = await crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['verify']);
    const ok = await crypto.subtle.verify('HMAC', key, unb64(p[2].replace(/-/g, '+').replace(/_/g, '/')), enc.encode(`${p[0]}.${p[1]}`));
    if (!ok) return null;
    const pl = JSON.parse(unb64url(p[1]));
    if (!pl.sub || pl.exp < Math.floor(Date.now() / 1000)) return null;
    return { id: pl.sub, name: pl.name, email: pl.email, role: pl.role };
  } catch { return null; }
}
const secret = (c: any): string => { if (!c.env.JWT_SECRET) throw new Error('JWT_SECRET is not configured'); return c.env.JWT_SECRET; };
app.use('/api/*', async (c, next) => {
  const header = c.req.header('Authorization') || '';
  if (header.startsWith('Bearer ')) {
    const user = await verifyToken(header.slice(7), secret(c));
    if (user) {
      const row: any = await c.env.DB.prepare('SELECT id,name,email,role,is_active FROM users WHERE id=?').bind(user.id).first();
      if (row && row.is_active === 1) c.set('user', { id: row.id, name: row.name, email: row.email, role: row.role });
    }
  }
  await next();
});
const requireAuth = async (c: any, next: any) => { if (!c.get('user')) return c.json({ error: 'Please log in to continue.' }, 401); await next(); };
const requireAdmin = async (c: any, next: any) => { const u = c.get('user'); if (!u) return c.json({ error: 'Please log in to continue.' }, 401); if (u.role !== 'admin') return c.json({ error: 'Admin access required.' }, 403); await next(); };
const requireTeacher = async (c: any, next: any) => { const u = c.get('user'); if (!u) return c.json({ error: 'Please log in to continue.' }, 401); if (u.role === 'student') return c.json({ error: 'Instructor or admin access required.' }, 403); await next(); };
const hits = new Map<string, number[]>();
const rateLimit = async (c: any, next: any) => {
  const ip = c.req.header('CF-Connecting-IP') || 'local'; const now = Date.now();
  const arr = (hits.get(ip) || []).filter((t) => now - t < 60_000);
  if (arr.length >= 40) return c.json({ error: 'Too many attempts. Try again in a minute.' }, 429);
  arr.push(now); hits.set(ip, arr); await next();
};
const emailOk = (e: unknown) => typeof e === 'string' && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e) && e.length <= 160;
const str = (v: unknown, min: number, max: number) => typeof v === 'string' && v.trim().length >= min && v.trim().length <= max;
const slugify = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 80) || 'course';
async function body(c: any) { try { return await c.req.json(); } catch { return {}; } }
async function log(db: D1Database, userId: number | null, action: string, entity = '', entityId: number | null = null) {
  try { await db.prepare('INSERT INTO activity_log (user_id,action,entity,entity_id) VALUES (?,?,?,?)').bind(userId, action, entity, entityId).run(); } catch { /* non-fatal */ }
}
const LEVELS = ['beginner', 'intermediate', 'advanced', 'all'];
const COURSE_SELECT = `SELECT c.*, cat.name AS category_name, cat.slug AS category_slug, u.name AS instructor_name, u.headline AS instructor_headline, u.avatar_url AS instructor_avatar,
  (SELECT COUNT(*) FROM lessons l WHERE l.course_id=c.id) AS lessons_count,
  (SELECT COALESCE(SUM(duration_minutes),0) FROM lessons l WHERE l.course_id=c.id) AS duration_minutes,
  (SELECT COUNT(*) FROM enrollments e WHERE e.course_id=c.id) AS students_count,
  (SELECT COALESCE(ROUND(AVG(rating),1),0) FROM reviews r WHERE r.course_id=c.id) AS rating,
  (SELECT COUNT(*) FROM reviews r WHERE r.course_id=c.id) AS reviews_count
  FROM courses c JOIN categories cat ON cat.id=c.category_id JOIN users u ON u.id=c.instructor_id`;
function decorate(rows: any[]) { rows.forEach((r) => { r.featured = !!r.featured; }); return rows; }
async function progressFor(db: D1Database, userId: number, courseId: number) {
  const row: any = await db.prepare(`SELECT (SELECT COUNT(*) FROM lessons WHERE course_id=?) AS total,
    (SELECT COUNT(*) FROM lesson_progress WHERE user_id=? AND course_id=?) AS done`).bind(courseId, userId, courseId).first();
  const total = row?.total || 0; const done = row?.done || 0;
  return { total_lessons: total, completed_lessons: done, progress_percent: total ? Math.round((done / total) * 100) : 0 };
}
async function ownCourse(c: any, courseId: number) {
  const u = c.get('user') as AuthUser;
  const row: any = await c.env.DB.prepare('SELECT * FROM courses WHERE id=?').bind(courseId).first();
  if (!row) return { error: c.json({ error: 'Course not found.' }, 404) };
  if (u.role !== 'admin' && row.instructor_id !== u.id) return { error: c.json({ error: 'You can only manage your own courses.' }, 403) };
  return { course: row, user: u };
}

app.get('/api/health', (c) => c.json({ ok: true, service: 'learnloop-api' }));
app.get('/api/meta', async (c) => {
  const categories = await c.env.DB.prepare(`SELECT cat.*, (SELECT COUNT(*) FROM courses WHERE category_id=cat.id AND status='published') AS courses_count FROM categories cat ORDER BY cat.name`).all();
  const stats: any = await c.env.DB.prepare(`SELECT (SELECT COUNT(*) FROM courses WHERE status='published') AS courses,
    (SELECT COUNT(*) FROM users WHERE role='student') AS students,
    (SELECT COUNT(*) FROM users WHERE role='instructor') AS instructors,
    (SELECT COUNT(*) FROM lessons) AS lessons, (SELECT COUNT(*) FROM enrollments) AS enrollments,
    (SELECT COALESCE(ROUND(AVG(rating),1),0) FROM reviews) AS avg_rating`).first();
  const testimonials = await c.env.DB.prepare(`SELECT r.rating, r.comment, u.name AS student_name, u.avatar_url, co.title AS course_title, co.slug AS course_slug
    FROM reviews r JOIN users u ON u.id=r.user_id JOIN courses co ON co.id=r.course_id ORDER BY r.rating DESC, r.id DESC LIMIT 6`).all();
  const instructors = await c.env.DB.prepare(`SELECT u.id,u.name,u.headline,u.bio,u.avatar_url,
    (SELECT COUNT(*) FROM courses WHERE instructor_id=u.id AND status='published') AS courses_count,
    (SELECT COUNT(*) FROM enrollments e JOIN courses co ON co.id=e.course_id WHERE co.instructor_id=u.id) AS students_count
    FROM users u WHERE u.role='instructor' AND u.is_active=1 ORDER BY students_count DESC`).all();
  return c.json({ categories: categories.results, stats, testimonials: testimonials.results, instructors: instructors.results });
});

/* auth */
app.post('/api/auth/register', rateLimit, async (c) => {
  const b = await body(c);
  if (!str(b.name, 2, 80)) return c.json({ error: 'Name must be 2-80 characters.' }, 400);
  if (!emailOk(b.email)) return c.json({ error: 'Enter a valid email address.' }, 400);
  if (typeof b.password !== 'string' || b.password.length < 8) return c.json({ error: 'Password must be at least 8 characters.' }, 400);
  const role: Role = b.role === 'instructor' ? 'instructor' : 'student';
  const email = b.email.trim().toLowerCase();
  if (await c.env.DB.prepare('SELECT id FROM users WHERE email=?').bind(email).first()) return c.json({ error: 'An account with this email already exists.' }, 409);
  const res = await c.env.DB.prepare('INSERT INTO users (name,email,password_hash,role,headline) VALUES (?,?,?,?,?)')
    .bind(b.name.trim(), email, await hashPassword(b.password), role, str(b.headline, 0, 120) ? b.headline.trim() : '').run();
  const user: AuthUser = { id: Number(res.meta.last_row_id), name: b.name.trim(), email, role };
  await log(c.env.DB, user.id, 'register', 'user', user.id);
  return c.json({ token: await signToken(user, secret(c)), user }, 201);
});
app.post('/api/auth/login', rateLimit, async (c) => {
  const b = await body(c);
  if (!emailOk(b.email) || typeof b.password !== 'string') return c.json({ error: 'Enter your email and password.' }, 400);
  const row: any = await c.env.DB.prepare('SELECT * FROM users WHERE email=?').bind(b.email.trim().toLowerCase()).first();
  if (!row || !(await verifyPassword(b.password, row.password_hash))) return c.json({ error: 'Invalid email or password.' }, 401);
  if (row.is_active !== 1) return c.json({ error: 'This account has been deactivated. Contact the administrator.' }, 403);
  const user: AuthUser = { id: row.id, name: row.name, email: row.email, role: row.role };
  await log(c.env.DB, user.id, 'login', 'user', user.id);
  return c.json({ token: await signToken(user, secret(c)), user });
});
app.post('/api/auth/logout', requireAuth, async (c) => c.json({ ok: true }));
app.get('/api/auth/me', requireAuth, async (c) => {
  const u = c.get('user') as AuthUser;
  const row: any = await c.env.DB.prepare('SELECT id,name,email,role,headline,bio,avatar_url,created_at FROM users WHERE id=?').bind(u.id).first();
  return c.json({ user: row });
});

/* public courses */
app.get('/api/courses', async (c) => {
  const q = c.req.query();
  const page = Math.max(1, parseInt(q.page || '1', 10) || 1);
  const limit = Math.min(24, Math.max(1, parseInt(q.limit || '9', 10) || 9));
  const where: string[] = ["c.status='published'"]; const binds: any[] = [];
  if (q.search) { where.push('(c.title LIKE ? OR c.subtitle LIKE ? OR c.description LIKE ?)'); const s = `%${q.search}%`; binds.push(s, s, s); }
  if (q.category) { where.push('cat.slug=?'); binds.push(q.category); }
  if (q.level && LEVELS.includes(q.level)) { where.push('c.level=?'); binds.push(q.level); }
  if (q.price === 'free') where.push('c.price=0');
  if (q.price === 'paid') where.push('c.price>0');
  if (q.max_price) { where.push('c.price<=?'); binds.push(+q.max_price); }
  if (q.featured === '1') where.push('c.featured=1');
  const sorts: Record<string, string> = { newest: 'c.created_at DESC', popular: 'students_count DESC', rating: 'rating DESC, reviews_count DESC', price_asc: 'c.price ASC', price_desc: 'c.price DESC', title: 'c.title ASC' };
  const order = sorts[q.sort || 'popular'] || sorts.popular;
  const whereSql = where.join(' AND ');
  const totalRow: any = await c.env.DB.prepare(`SELECT COUNT(*) AS n FROM courses c JOIN categories cat ON cat.id=c.category_id WHERE ${whereSql}`).bind(...binds).first();
  const rows = await c.env.DB.prepare(`${COURSE_SELECT} WHERE ${whereSql} ORDER BY ${order} LIMIT ? OFFSET ?`).bind(...binds, limit, (page - 1) * limit).all();
  const data = decorate(rows.results as any[]);
  const u = c.get('user');
  if (u && data.length) {
    const enr = await c.env.DB.prepare(`SELECT course_id FROM enrollments WHERE user_id=? AND course_id IN (${data.map(() => '?').join(',')})`).bind(u.id, ...data.map((d) => d.id)).all();
    const set = new Set((enr.results as any[]).map((e) => e.course_id));
    data.forEach((d) => (d.enrolled = set.has(d.id)));
  }
  return c.json({ data, page, limit, total: totalRow.n, pages: Math.max(1, Math.ceil(totalRow.n / limit)) });
});
app.get('/api/courses/:slug', async (c) => {
  const row: any = await c.env.DB.prepare(`${COURSE_SELECT} WHERE c.slug=?`).bind(c.req.param('slug')).first();
  if (!row) return c.json({ error: 'Course not found.' }, 404);
  const u = c.get('user');
  if (row.status !== 'published' && (!u || (u.role !== 'admin' && u.id !== row.instructor_id))) return c.json({ error: 'Course not found.' }, 404);
  decorate([row]);
  const lessons = await c.env.DB.prepare('SELECT id,title,duration_minutes,sort_order,is_preview FROM lessons WHERE course_id=? ORDER BY sort_order,id').bind(row.id).all();
  row.lessons = (lessons.results as any[]).map((l) => ({ ...l, is_preview: !!l.is_preview }));
  const reviews = await c.env.DB.prepare(`SELECT r.id,r.rating,r.comment,r.created_at,u.name AS student_name,u.avatar_url FROM reviews r JOIN users u ON u.id=r.user_id WHERE r.course_id=? ORDER BY r.id DESC`).bind(row.id).all();
  row.reviews = reviews.results;
  const quizzes = await c.env.DB.prepare(`SELECT q.id,q.title,q.description,q.pass_percent,(SELECT COUNT(*) FROM quiz_questions WHERE quiz_id=q.id) AS questions_count FROM quizzes q WHERE q.course_id=?`).bind(row.id).all();
  row.quizzes = quizzes.results;
  const instructor: any = await c.env.DB.prepare(`SELECT id,name,headline,bio,avatar_url FROM users WHERE id=?`).bind(row.instructor_id).first();
  row.instructor = instructor;
  const similar = await c.env.DB.prepare(`${COURSE_SELECT} WHERE c.status='published' AND c.id<>? AND c.category_id=? ORDER BY students_count DESC LIMIT 3`).bind(row.id, row.category_id).all();
  row.similar = decorate(similar.results as any[]);
  row.enrolled = false;
  if (u) {
    const enr = await c.env.DB.prepare('SELECT id FROM enrollments WHERE user_id=? AND course_id=?').bind(u.id, row.id).first();
    row.enrolled = !!enr;
    if (enr) Object.assign(row, await progressFor(c.env.DB, u.id, row.id));
  }
  return c.json({ data: row });
});
app.get('/api/instructors', async (c) => {
  const rows = await c.env.DB.prepare(`SELECT u.id,u.name,u.headline,u.bio,u.avatar_url,
    (SELECT COUNT(*) FROM courses WHERE instructor_id=u.id AND status='published') AS courses_count,
    (SELECT COUNT(*) FROM enrollments e JOIN courses co ON co.id=e.course_id WHERE co.instructor_id=u.id) AS students_count,
    (SELECT COALESCE(ROUND(AVG(r.rating),1),0) FROM reviews r JOIN courses co ON co.id=r.course_id WHERE co.instructor_id=u.id) AS rating
    FROM users u WHERE u.role='instructor' AND u.is_active=1 ORDER BY students_count DESC`).all();
  return c.json({ data: rows.results });
});
app.get('/api/instructors/:id', async (c) => {
  const row: any = await c.env.DB.prepare(`SELECT id,name,headline,bio,avatar_url,created_at FROM users WHERE id=? AND role='instructor' AND is_active=1`).bind(+c.req.param('id')).first();
  if (!row) return c.json({ error: 'Instructor not found.' }, 404);
  const courses = await c.env.DB.prepare(`${COURSE_SELECT} WHERE c.status='published' AND c.instructor_id=? ORDER BY students_count DESC`).bind(row.id).all();
  row.courses = decorate(courses.results as any[]);
  row.students_count = row.courses.reduce((a: number, x: any) => a + (x.students_count || 0), 0);
  return c.json({ data: row });
});

/* student: enrollment, learning, progress, quizzes, reviews, certificates */
app.post('/api/enrollments', requireAuth, async (c) => {
  const u = c.get('user') as AuthUser; const b = await body(c);
  const course: any = await c.env.DB.prepare("SELECT id,title,price FROM courses WHERE id=? AND status='published'").bind(+b.course_id).first();
  if (!course) return c.json({ error: 'Course not found.' }, 404);
  const existing = await c.env.DB.prepare('SELECT id FROM enrollments WHERE user_id=? AND course_id=?').bind(u.id, course.id).first();
  if (existing) return c.json({ ok: true, already_enrolled: true, message: 'You are already enrolled in this course.' });
  const res = await c.env.DB.prepare('INSERT INTO enrollments (user_id,course_id) VALUES (?,?)').bind(u.id, course.id).run();
  await log(c.env.DB, u.id, 'enroll', 'course', course.id);
  return c.json({ id: Number(res.meta.last_row_id), message: course.price === 0 ? 'Enrolled for free. Happy learning!' : 'Demo checkout complete — no real payment was taken. You are enrolled!' }, 201);
});
app.get('/api/me/courses', requireAuth, async (c) => {
  const u = c.get('user') as AuthUser;
  const rows = await c.env.DB.prepare(`${COURSE_SELECT} JOIN enrollments e ON e.course_id=c.id WHERE e.user_id=? ORDER BY e.enrolled_at DESC`).bind(u.id).all();
  const data = decorate(rows.results as any[]);
  for (const d of data) { Object.assign(d, await progressFor(c.env.DB, u.id, d.id)); d.enrolled = true; }
  return c.json({ data });
});
app.get('/api/me/quiz-attempts', requireAuth, async (c) => {
  const u = c.get('user') as AuthUser;
  const rows = await c.env.DB.prepare(`SELECT a.*, q.title AS quiz_title, co.title AS course_title, co.slug AS course_slug
    FROM quiz_attempts a JOIN quizzes q ON q.id=a.quiz_id JOIN courses co ON co.id=a.course_id WHERE a.user_id=? ORDER BY a.id DESC`).bind(u.id).all();
  return c.json({ data: (rows.results as any[]).map((r) => ({ ...r, passed: !!r.passed })) });
});
app.get('/api/me/certificates', requireAuth, async (c) => {
  const u = c.get('user') as AuthUser;
  const rows = await c.env.DB.prepare(`${COURSE_SELECT} JOIN enrollments e ON e.course_id=c.id WHERE e.user_id=?`).bind(u.id).all();
  const out: any[] = [];
  for (const d of decorate(rows.results as any[])) { const p = await progressFor(c.env.DB, u.id, d.id); if (p.total_lessons > 0 && p.progress_percent === 100) out.push({ ...d, ...p }); }
  return c.json({ data: out });
});
app.get('/api/learn/:courseId', requireAuth, async (c) => {
  const u = c.get('user') as AuthUser; const courseId = +c.req.param('courseId');
  const course: any = await c.env.DB.prepare(`${COURSE_SELECT} WHERE c.id=?`).bind(courseId).first();
  if (!course) return c.json({ error: 'Course not found.' }, 404);
  const enr = await c.env.DB.prepare('SELECT id FROM enrollments WHERE user_id=? AND course_id=?').bind(u.id, courseId).first();
  if (!enr && u.role === 'student') return c.json({ error: 'Enroll in this course to access lessons.' }, 403);
  decorate([course]);
  const lessons = await c.env.DB.prepare(`SELECT l.*, CASE WHEN lp.id IS NULL THEN 0 ELSE 1 END AS completed FROM lessons l
    LEFT JOIN lesson_progress lp ON lp.lesson_id=l.id AND lp.user_id=? WHERE l.course_id=? ORDER BY l.sort_order,l.id`).bind(u.id, courseId).all();
  course.lessons = (lessons.results as any[]).map((l) => ({ ...l, completed: !!l.completed, is_preview: !!l.is_preview }));
  const quizzes = await c.env.DB.prepare(`SELECT q.id,q.title,q.description,q.pass_percent,(SELECT COUNT(*) FROM quiz_questions WHERE quiz_id=q.id) AS questions_count,
    (SELECT MAX(percent) FROM quiz_attempts WHERE quiz_id=q.id AND user_id=?) AS best_percent FROM quizzes q WHERE q.course_id=?`).bind(u.id, courseId).all();
  course.quizzes = quizzes.results;
  Object.assign(course, await progressFor(c.env.DB, u.id, courseId));
  return c.json({ data: course });
});
app.post('/api/lessons/:id/complete', requireAuth, async (c) => {
  const u = c.get('user') as AuthUser; const lessonId = +c.req.param('id'); const b = await body(c);
  const lesson: any = await c.env.DB.prepare('SELECT * FROM lessons WHERE id=?').bind(lessonId).first();
  if (!lesson) return c.json({ error: 'Lesson not found.' }, 404);
  const enr = await c.env.DB.prepare('SELECT id FROM enrollments WHERE user_id=? AND course_id=?').bind(u.id, lesson.course_id).first();
  if (!enr && u.role === 'student') return c.json({ error: 'Enroll in this course first.' }, 403);
  if (b.completed === false) {
    await c.env.DB.prepare('DELETE FROM lesson_progress WHERE user_id=? AND lesson_id=?').bind(u.id, lessonId).run();
  } else {
    await c.env.DB.prepare('INSERT OR IGNORE INTO lesson_progress (user_id,course_id,lesson_id) VALUES (?,?,?)').bind(u.id, lesson.course_id, lessonId).run();
  }
  const p = await progressFor(c.env.DB, u.id, lesson.course_id);
  if (p.progress_percent === 100) await c.env.DB.prepare("UPDATE enrollments SET completed_at=COALESCE(completed_at,datetime('now')) WHERE user_id=? AND course_id=?").bind(u.id, lesson.course_id).run();
  await log(c.env.DB, u.id, b.completed === false ? 'lesson.uncomplete' : 'lesson.complete', 'lesson', lessonId);
  return c.json({ ok: true, ...p, message: p.progress_percent === 100 ? 'Course complete! Your demo certificate is ready.' : 'Progress saved.' });
});
app.get('/api/certificate/:courseId', requireAuth, async (c) => {
  const u = c.get('user') as AuthUser; const courseId = +c.req.param('courseId');
  const course: any = await c.env.DB.prepare(`${COURSE_SELECT} WHERE c.id=?`).bind(courseId).first();
  if (!course) return c.json({ error: 'Course not found.' }, 404);
  const p = await progressFor(c.env.DB, u.id, courseId);
  if (p.total_lessons === 0 || p.progress_percent < 100) return c.json({ error: 'Complete all lessons to unlock your demo certificate.', ...p }, 403);
  const enr: any = await c.env.DB.prepare('SELECT enrolled_at,completed_at FROM enrollments WHERE user_id=? AND course_id=?').bind(u.id, courseId).first();
  return c.json({ data: { student_name: u.name, course_title: course.title, instructor_name: course.instructor_name, completed_at: enr?.completed_at || new Date().toISOString(), certificate_id: `LL-${courseId}-${u.id}`, demo: true } });
});
app.post('/api/reviews', requireAuth, async (c) => {
  const u = c.get('user') as AuthUser; const b = await body(c);
  if (!Number.isInteger(+b.rating) || +b.rating < 1 || +b.rating > 5) return c.json({ error: 'Rating must be 1-5 stars.' }, 400);
  if (!str(b.comment, 3, 1000)) return c.json({ error: 'Review must be 3-1000 characters.' }, 400);
  const enr = await c.env.DB.prepare('SELECT id FROM enrollments WHERE user_id=? AND course_id=?').bind(u.id, +b.course_id).first();
  if (!enr) return c.json({ error: 'Enroll in this course before reviewing it.' }, 403);
  await c.env.DB.prepare(`INSERT INTO reviews (user_id,course_id,rating,comment) VALUES (?,?,?,?)
    ON CONFLICT(user_id,course_id) DO UPDATE SET rating=excluded.rating, comment=excluded.comment`).bind(u.id, +b.course_id, +b.rating, b.comment.trim()).run();
  return c.json({ ok: true, message: 'Thanks for your review!' }, 201);
});
app.get('/api/quizzes/:id', requireAuth, async (c) => {
  const u = c.get('user') as AuthUser;
  const quiz: any = await c.env.DB.prepare(`SELECT q.*, co.title AS course_title, co.slug AS course_slug, co.instructor_id FROM quizzes q JOIN courses co ON co.id=q.course_id WHERE q.id=?`).bind(+c.req.param('id')).first();
  if (!quiz) return c.json({ error: 'Quiz not found.' }, 404);
  const enr = await c.env.DB.prepare('SELECT id FROM enrollments WHERE user_id=? AND course_id=?').bind(u.id, quiz.course_id).first();
  if (!enr && u.role !== 'admin' && quiz.instructor_id !== u.id) return c.json({ error: 'Enroll in this course to take the quiz.' }, 403);
  const qs = await c.env.DB.prepare('SELECT id,question,options_json,sort_order FROM quiz_questions WHERE quiz_id=? ORDER BY sort_order,id').bind(quiz.id).all();
  quiz.questions = (qs.results as any[]).map((x) => ({ id: x.id, question: x.question, options: JSON.parse(x.options_json) }));
  delete quiz.instructor_id;
  return c.json({ data: quiz });
});
app.post('/api/quizzes/:id/attempt', requireAuth, async (c) => {
  const u = c.get('user') as AuthUser; const b = await body(c);
  const quiz: any = await c.env.DB.prepare('SELECT * FROM quizzes WHERE id=?').bind(+c.req.param('id')).first();
  if (!quiz) return c.json({ error: 'Quiz not found.' }, 404);
  const enr = await c.env.DB.prepare('SELECT id FROM enrollments WHERE user_id=? AND course_id=?').bind(u.id, quiz.course_id).first();
  if (!enr && u.role === 'student') return c.json({ error: 'Enroll in this course to take the quiz.' }, 403);
  const qs = await c.env.DB.prepare('SELECT * FROM quiz_questions WHERE quiz_id=? ORDER BY sort_order,id').bind(quiz.id).all();
  const questions = qs.results as any[];
  if (!questions.length) return c.json({ error: 'This quiz has no questions yet.' }, 400);
  if (!Array.isArray(b.answers) || b.answers.length !== questions.length || b.answers.some((a: any) => !Number.isInteger(a) || a < 0)) return c.json({ error: 'Please answer every question.' }, 400);
  let score = 0;
  const review = questions.map((qq, i) => { const correct = b.answers[i] === qq.correct_index; if (correct) score++; return { question_id: qq.id, question: qq.question, options: JSON.parse(qq.options_json), your_answer: b.answers[i], correct_index: qq.correct_index, correct }; });
  const total = questions.length; const percent = Math.round((score / total) * 100); const passed = percent >= quiz.pass_percent;
  const res = await c.env.DB.prepare('INSERT INTO quiz_attempts (user_id,quiz_id,course_id,score,total,percent,passed,answers_json) VALUES (?,?,?,?,?,?,?,?)')
    .bind(u.id, quiz.id, quiz.course_id, score, total, percent, passed ? 1 : 0, JSON.stringify(b.answers)).run();
  await log(c.env.DB, u.id, 'quiz.attempt', 'quiz', quiz.id);
  return c.json({ id: Number(res.meta.last_row_id), score, total, percent, passed, pass_percent: quiz.pass_percent, review, message: passed ? 'Well done — you passed!' : 'Keep practising and try again.' }, 201);
});

/* instructor + admin course/lesson/quiz/question CRUD */
function validateCourse(b: any): string | null {
  if (!str(b.title, 5, 140)) return 'Title must be 5-140 characters.';
  if (!str(b.subtitle, 0, 200)) return 'Subtitle is too long.';
  if (!str(b.description, 0, 5000)) return 'Description is too long.';
  if (!Number.isInteger(+b.category_id) || +b.category_id <= 0) return 'Choose a category.';
  if (!LEVELS.includes(b.level)) return 'Choose a valid level.';
  if (!Number.isFinite(+b.price) || +b.price < 0 || +b.price > 100000) return 'Enter a valid price (0 = free).';
  if (b.thumbnail_url && !/^https?:\/\//.test(b.thumbnail_url)) return 'Thumbnail must be an http(s) URL.';
  if (b.status && !['published', 'draft'].includes(b.status)) return 'Invalid status.';
  return null;
}
async function uniqueSlug(db: D1Database, title: string, excludeId = 0) {
  let slug = slugify(title); let n = 2;
  while (await db.prepare('SELECT id FROM courses WHERE slug=? AND id<>?').bind(slug, excludeId).first()) slug = `${slugify(title)}-${n++}`;
  return slug;
}
app.get('/api/instructor/stats', requireTeacher, async (c) => {
  const u = c.get('user') as AuthUser;
  const where = u.role === 'admin' ? '1=1' : 'instructor_id=?'; const binds = u.role === 'admin' ? [] : [u.id];
  const stats: any = await c.env.DB.prepare(`SELECT (SELECT COUNT(*) FROM courses WHERE ${where}) AS courses,
    (SELECT COUNT(*) FROM enrollments e JOIN courses co ON co.id=e.course_id WHERE ${u.role === 'admin' ? '1=1' : 'co.instructor_id=?'}) AS students,
    (SELECT COUNT(*) FROM lessons l JOIN courses co ON co.id=l.course_id WHERE ${u.role === 'admin' ? '1=1' : 'co.instructor_id=?'}) AS lessons`).bind(...binds, ...binds, ...binds).first();
  return c.json({ stats });
});
app.get('/api/instructor/courses', requireTeacher, async (c) => {
  const u = c.get('user') as AuthUser;
  const rows = u.role === 'admin'
    ? await c.env.DB.prepare(`${COURSE_SELECT} ORDER BY c.created_at DESC`).all()
    : await c.env.DB.prepare(`${COURSE_SELECT} WHERE c.instructor_id=? ORDER BY c.created_at DESC`).bind(u.id).all();
  return c.json({ data: decorate(rows.results as any[]) });
});
app.get('/api/instructor/students', requireTeacher, async (c) => {
  const u = c.get('user') as AuthUser;
  const q = c.req.query(); const page = Math.max(1, parseInt(q.page || '1', 10) || 1); const limit = Math.min(50, Math.max(1, parseInt(q.limit || '10', 10) || 10));
  const where: string[] = [u.role === 'admin' ? '1=1' : 'co.instructor_id=?']; const binds: any[] = u.role === 'admin' ? [] : [u.id];
  if (q.search) { where.push('(u.name LIKE ? OR u.email LIKE ? OR co.title LIKE ?)'); const s = `%${q.search}%`; binds.push(s, s, s); }
  const whereSql = where.join(' AND ');
  const totalRow: any = await c.env.DB.prepare(`SELECT COUNT(*) AS n FROM enrollments e JOIN users u ON u.id=e.user_id JOIN courses co ON co.id=e.course_id WHERE ${whereSql}`).bind(...binds).first();
  const rows = await c.env.DB.prepare(`SELECT e.id,e.enrolled_at,e.completed_at,u.name AS student_name,u.email AS student_email,co.title AS course_title,co.id AS course_id,u.id AS user_id,
    (SELECT COUNT(*) FROM lessons WHERE course_id=co.id) AS total_lessons,
    (SELECT COUNT(*) FROM lesson_progress WHERE user_id=u.id AND course_id=co.id) AS done_lessons
    FROM enrollments e JOIN users u ON u.id=e.user_id JOIN courses co ON co.id=e.course_id WHERE ${whereSql} ORDER BY e.enrolled_at DESC LIMIT ? OFFSET ?`).bind(...binds, limit, (page - 1) * limit).all();
  const data = (rows.results as any[]).map((r) => ({ ...r, progress_percent: r.total_lessons ? Math.round((r.done_lessons / r.total_lessons) * 100) : 0 }));
  return c.json({ data, page, limit, total: totalRow.n, pages: Math.max(1, Math.ceil(totalRow.n / limit)) });
});
app.post('/api/courses', requireTeacher, async (c) => {
  const u = c.get('user') as AuthUser; const b = await body(c);
  const err = validateCourse(b); if (err) return c.json({ error: err }, 400);
  const cat = await c.env.DB.prepare('SELECT id FROM categories WHERE id=?').bind(+b.category_id).first();
  if (!cat) return c.json({ error: 'Category not found.' }, 400);
  const instructorId = u.role === 'admin' && b.instructor_id ? +b.instructor_id : u.id;
  const slug = await uniqueSlug(c.env.DB, b.title);
  const res = await c.env.DB.prepare(`INSERT INTO courses (slug,title,subtitle,description,category_id,instructor_id,level,price,thumbnail_url,status,featured,language) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)`)
    .bind(slug, b.title.trim(), (b.subtitle || '').trim(), (b.description || '').trim(), +b.category_id, instructorId, b.level, Math.round(+b.price), (b.thumbnail_url || '').trim(), b.status || 'published', u.role === 'admin' && b.featured ? 1 : 0, str(b.language, 1, 40) ? b.language.trim() : 'English').run();
  const id = Number(res.meta.last_row_id);
  await log(c.env.DB, u.id, 'course.create', 'course', id);
  return c.json({ id, slug, message: 'Course created.' }, 201);
});
app.put('/api/courses/:id', requireTeacher, async (c) => {
  const id = +c.req.param('id'); const check = await ownCourse(c, id); if (check.error) return check.error;
  const b = await body(c); const merged = { ...check.course, ...b };
  const err = validateCourse(merged); if (err) return c.json({ error: err }, 400);
  const u = c.get('user') as AuthUser;
  await c.env.DB.prepare(`UPDATE courses SET title=?,subtitle=?,description=?,category_id=?,level=?,price=?,thumbnail_url=?,status=?,featured=?,language=?,updated_at=datetime('now') WHERE id=?`)
    .bind(merged.title.trim(), (merged.subtitle || '').trim(), (merged.description || '').trim(), +merged.category_id, merged.level, Math.round(+merged.price), (merged.thumbnail_url || '').trim(), merged.status || 'published', u.role === 'admin' ? (merged.featured ? 1 : 0) : check.course.featured, merged.language || 'English', id).run();
  await log(c.env.DB, u.id, 'course.update', 'course', id);
  return c.json({ ok: true, message: 'Course updated.' });
});
app.delete('/api/courses/:id', requireTeacher, async (c) => {
  const id = +c.req.param('id'); const check = await ownCourse(c, id); if (check.error) return check.error;
  await c.env.DB.prepare('DELETE FROM courses WHERE id=?').bind(id).run();
  await log(c.env.DB, (c.get('user') as AuthUser).id, 'course.delete', 'course', id);
  return c.json({ ok: true, message: 'Course deleted.' });
});
app.get('/api/courses/:id/manage', requireTeacher, async (c) => {
  const id = +c.req.param('id'); const check = await ownCourse(c, id); if (check.error) return check.error;
  const course: any = await c.env.DB.prepare(`${COURSE_SELECT} WHERE c.id=?`).bind(id).first(); decorate([course]);
  const lessons = await c.env.DB.prepare('SELECT * FROM lessons WHERE course_id=? ORDER BY sort_order,id').bind(id).all();
  course.lessons = lessons.results;
  const quizzes = await c.env.DB.prepare('SELECT * FROM quizzes WHERE course_id=?').bind(id).all();
  course.quizzes = [];
  for (const quiz of quizzes.results as any[]) {
    const qs = await c.env.DB.prepare('SELECT * FROM quiz_questions WHERE quiz_id=? ORDER BY sort_order,id').bind(quiz.id).all();
    quiz.questions = (qs.results as any[]).map((x) => ({ ...x, options: JSON.parse(x.options_json) }));
    course.quizzes.push(quiz);
  }
  return c.json({ data: course });
});
function validateLesson(b: any): string | null {
  if (!str(b.title, 3, 160)) return 'Lesson title must be 3-160 characters.';
  if (!str(b.content, 0, 8000)) return 'Lesson content is too long.';
  if (b.duration_minutes !== undefined && (!Number.isInteger(+b.duration_minutes) || +b.duration_minutes < 1 || +b.duration_minutes > 600)) return 'Duration must be 1-600 minutes.';
  if (b.video_url && !/^https?:\/\//.test(b.video_url)) return 'Video URL must be http(s).';
  return null;
}
app.post('/api/courses/:id/lessons', requireTeacher, async (c) => {
  const id = +c.req.param('id'); const check = await ownCourse(c, id); if (check.error) return check.error;
  const b = await body(c); const err = validateLesson(b); if (err) return c.json({ error: err }, 400);
  const maxRow: any = await c.env.DB.prepare('SELECT COALESCE(MAX(sort_order),-1) AS m FROM lessons WHERE course_id=?').bind(id).first();
  const res = await c.env.DB.prepare('INSERT INTO lessons (course_id,title,content,video_url,duration_minutes,sort_order,is_preview) VALUES (?,?,?,?,?,?,?)')
    .bind(id, b.title.trim(), (b.content || '').trim(), (b.video_url || '').trim(), +b.duration_minutes || 10, b.sort_order !== undefined ? +b.sort_order : maxRow.m + 1, b.is_preview ? 1 : 0).run();
  return c.json({ id: Number(res.meta.last_row_id), message: 'Lesson added.' }, 201);
});
app.put('/api/lessons/:id', requireTeacher, async (c) => {
  const lesson: any = await c.env.DB.prepare('SELECT * FROM lessons WHERE id=?').bind(+c.req.param('id')).first();
  if (!lesson) return c.json({ error: 'Lesson not found.' }, 404);
  const check = await ownCourse(c, lesson.course_id); if (check.error) return check.error;
  const b = await body(c); const merged = { ...lesson, ...b }; const err = validateLesson(merged); if (err) return c.json({ error: err }, 400);
  await c.env.DB.prepare('UPDATE lessons SET title=?,content=?,video_url=?,duration_minutes=?,sort_order=?,is_preview=? WHERE id=?')
    .bind(merged.title.trim(), (merged.content || '').trim(), (merged.video_url || '').trim(), +merged.duration_minutes || 10, +merged.sort_order || 0, merged.is_preview ? 1 : 0, lesson.id).run();
  return c.json({ ok: true, message: 'Lesson updated.' });
});
app.delete('/api/lessons/:id', requireTeacher, async (c) => {
  const lesson: any = await c.env.DB.prepare('SELECT * FROM lessons WHERE id=?').bind(+c.req.param('id')).first();
  if (!lesson) return c.json({ error: 'Lesson not found.' }, 404);
  const check = await ownCourse(c, lesson.course_id); if (check.error) return check.error;
  await c.env.DB.prepare('DELETE FROM lessons WHERE id=?').bind(lesson.id).run();
  return c.json({ ok: true, message: 'Lesson deleted.' });
});
app.post('/api/courses/:id/quizzes', requireTeacher, async (c) => {
  const id = +c.req.param('id'); const check = await ownCourse(c, id); if (check.error) return check.error;
  const b = await body(c);
  if (!str(b.title, 3, 140)) return c.json({ error: 'Quiz title must be 3-140 characters.' }, 400);
  if (b.pass_percent !== undefined && (!Number.isInteger(+b.pass_percent) || +b.pass_percent < 1 || +b.pass_percent > 100)) return c.json({ error: 'Pass percent must be 1-100.' }, 400);
  const res = await c.env.DB.prepare('INSERT INTO quizzes (course_id,title,description,pass_percent) VALUES (?,?,?,?)')
    .bind(id, b.title.trim(), (b.description || '').trim().slice(0, 1000), +b.pass_percent || 60).run();
  return c.json({ id: Number(res.meta.last_row_id), message: 'Quiz created.' }, 201);
});
app.put('/api/quizzes/:id', requireTeacher, async (c) => {
  const quiz: any = await c.env.DB.prepare('SELECT * FROM quizzes WHERE id=?').bind(+c.req.param('id')).first();
  if (!quiz) return c.json({ error: 'Quiz not found.' }, 404);
  const check = await ownCourse(c, quiz.course_id); if (check.error) return check.error;
  const b = await body(c); const merged = { ...quiz, ...b };
  if (!str(merged.title, 3, 140)) return c.json({ error: 'Quiz title must be 3-140 characters.' }, 400);
  await c.env.DB.prepare('UPDATE quizzes SET title=?,description=?,pass_percent=? WHERE id=?').bind(merged.title.trim(), (merged.description || '').trim(), +merged.pass_percent || 60, quiz.id).run();
  return c.json({ ok: true, message: 'Quiz updated.' });
});
app.delete('/api/quizzes/:id', requireTeacher, async (c) => {
  const quiz: any = await c.env.DB.prepare('SELECT * FROM quizzes WHERE id=?').bind(+c.req.param('id')).first();
  if (!quiz) return c.json({ error: 'Quiz not found.' }, 404);
  const check = await ownCourse(c, quiz.course_id); if (check.error) return check.error;
  await c.env.DB.prepare('DELETE FROM quizzes WHERE id=?').bind(quiz.id).run();
  return c.json({ ok: true, message: 'Quiz deleted.' });
});
function validateQuestion(b: any): string | null {
  if (!str(b.question, 3, 500)) return 'Question must be 3-500 characters.';
  if (!Array.isArray(b.options) || b.options.length < 2 || b.options.length > 6 || b.options.some((o: any) => !str(o, 1, 300))) return 'Provide 2-6 non-empty options.';
  if (!Number.isInteger(+b.correct_index) || +b.correct_index < 0 || +b.correct_index >= b.options.length) return 'Choose the correct option.';
  return null;
}
app.post('/api/quizzes/:id/questions', requireTeacher, async (c) => {
  const quiz: any = await c.env.DB.prepare('SELECT * FROM quizzes WHERE id=?').bind(+c.req.param('id')).first();
  if (!quiz) return c.json({ error: 'Quiz not found.' }, 404);
  const check = await ownCourse(c, quiz.course_id); if (check.error) return check.error;
  const b = await body(c); const err = validateQuestion(b); if (err) return c.json({ error: err }, 400);
  const maxRow: any = await c.env.DB.prepare('SELECT COALESCE(MAX(sort_order),-1) AS m FROM quiz_questions WHERE quiz_id=?').bind(quiz.id).first();
  const res = await c.env.DB.prepare('INSERT INTO quiz_questions (quiz_id,question,options_json,correct_index,sort_order) VALUES (?,?,?,?,?)')
    .bind(quiz.id, b.question.trim(), JSON.stringify(b.options.map((o: string) => o.trim())), +b.correct_index, maxRow.m + 1).run();
  return c.json({ id: Number(res.meta.last_row_id), message: 'Question added.' }, 201);
});
app.put('/api/questions/:id', requireTeacher, async (c) => {
  const qRow: any = await c.env.DB.prepare('SELECT qq.*, q.course_id FROM quiz_questions qq JOIN quizzes q ON q.id=qq.quiz_id WHERE qq.id=?').bind(+c.req.param('id')).first();
  if (!qRow) return c.json({ error: 'Question not found.' }, 404);
  const check = await ownCourse(c, qRow.course_id); if (check.error) return check.error;
  const b = await body(c); const err = validateQuestion(b); if (err) return c.json({ error: err }, 400);
  await c.env.DB.prepare('UPDATE quiz_questions SET question=?,options_json=?,correct_index=? WHERE id=?')
    .bind(b.question.trim(), JSON.stringify(b.options.map((o: string) => o.trim())), +b.correct_index, qRow.id).run();
  return c.json({ ok: true, message: 'Question updated.' });
});
app.delete('/api/questions/:id', requireTeacher, async (c) => {
  const qRow: any = await c.env.DB.prepare('SELECT qq.*, q.course_id FROM quiz_questions qq JOIN quizzes q ON q.id=qq.quiz_id WHERE qq.id=?').bind(+c.req.param('id')).first();
  if (!qRow) return c.json({ error: 'Question not found.' }, 404);
  const check = await ownCourse(c, qRow.course_id); if (check.error) return check.error;
  await c.env.DB.prepare('DELETE FROM quiz_questions WHERE id=?').bind(qRow.id).run();
  return c.json({ ok: true, message: 'Question deleted.' });
});

/* admin */
app.get('/api/admin/stats', requireAdmin, async (c) => {
  const stats: any = await c.env.DB.prepare(`SELECT (SELECT COUNT(*) FROM users) AS users,
    (SELECT COUNT(*) FROM users WHERE role='student') AS students,
    (SELECT COUNT(*) FROM users WHERE role='instructor') AS instructors,
    (SELECT COUNT(*) FROM courses) AS courses, (SELECT COUNT(*) FROM lessons) AS lessons,
    (SELECT COUNT(*) FROM quizzes) AS quizzes, (SELECT COUNT(*) FROM enrollments) AS enrollments,
    (SELECT COUNT(*) FROM quiz_attempts) AS quiz_attempts, (SELECT COUNT(*) FROM reviews) AS reviews,
    (SELECT COALESCE(SUM(co.price),0) FROM enrollments e JOIN courses co ON co.id=e.course_id) AS demo_revenue`).first();
  const recent = await c.env.DB.prepare(`SELECT a.*, u.name AS user_name FROM activity_log a LEFT JOIN users u ON u.id=a.user_id ORDER BY a.id DESC LIMIT 10`).all();
  const byCategory = await c.env.DB.prepare(`SELECT cat.name, COUNT(co.id) AS n FROM categories cat LEFT JOIN courses co ON co.category_id=cat.id GROUP BY cat.id ORDER BY n DESC`).all();
  return c.json({ stats, recent: recent.results, by_category: byCategory.results });
});
app.get('/api/admin/users', requireAdmin, async (c) => {
  const q = c.req.query(); const page = Math.max(1, parseInt(q.page || '1', 10) || 1); const limit = Math.min(50, Math.max(1, parseInt(q.limit || '10', 10) || 10));
  const where: string[] = ['1=1']; const binds: any[] = [];
  if (q.search) { where.push('(name LIKE ? OR email LIKE ?)'); binds.push(`%${q.search}%`, `%${q.search}%`); }
  if (q.role && ['admin', 'instructor', 'student'].includes(q.role)) { where.push('role=?'); binds.push(q.role); }
  const whereSql = where.join(' AND ');
  const totalRow: any = await c.env.DB.prepare(`SELECT COUNT(*) AS n FROM users WHERE ${whereSql}`).bind(...binds).first();
  const rows = await c.env.DB.prepare(`SELECT id,name,email,role,headline,is_active,created_at,
    (SELECT COUNT(*) FROM enrollments WHERE user_id=users.id) AS enrollments,
    (SELECT COUNT(*) FROM courses WHERE instructor_id=users.id) AS courses FROM users WHERE ${whereSql} ORDER BY created_at DESC LIMIT ? OFFSET ?`).bind(...binds, limit, (page - 1) * limit).all();
  return c.json({ data: rows.results, page, limit, total: totalRow.n, pages: Math.max(1, Math.ceil(totalRow.n / limit)) });
});
app.patch('/api/admin/users/:id', requireAdmin, async (c) => {
  const me = c.get('user') as AuthUser; const id = +c.req.param('id'); const b = await body(c);
  if (id === me.id && ((b.role && b.role !== 'admin') || b.is_active === 0)) return c.json({ error: 'You cannot demote or deactivate your own admin account.' }, 400);
  if (b.role && !['admin', 'instructor', 'student'].includes(b.role)) return c.json({ error: 'Invalid role.' }, 400);
  const row: any = await c.env.DB.prepare('SELECT * FROM users WHERE id=?').bind(id).first();
  if (!row) return c.json({ error: 'User not found.' }, 404);
  await c.env.DB.prepare("UPDATE users SET role=?,is_active=?,updated_at=datetime('now') WHERE id=?")
    .bind(b.role ?? row.role, b.is_active === undefined ? row.is_active : (b.is_active ? 1 : 0), id).run();
  await log(c.env.DB, me.id, 'user.update', 'user', id);
  return c.json({ ok: true, message: 'User updated.' });
});
app.delete('/api/admin/users/:id', requireAdmin, async (c) => {
  const me = c.get('user') as AuthUser; const id = +c.req.param('id');
  if (id === me.id) return c.json({ error: 'You cannot delete your own account.' }, 400);
  const res = await c.env.DB.prepare('DELETE FROM users WHERE id=?').bind(id).run();
  if (!res.meta.changes) return c.json({ error: 'User not found.' }, 404);
  await log(c.env.DB, me.id, 'user.delete', 'user', id);
  return c.json({ ok: true, message: 'User deleted.' });
});
app.get('/api/admin/courses', requireAdmin, async (c) => {
  const q = c.req.query(); const page = Math.max(1, parseInt(q.page || '1', 10) || 1); const limit = Math.min(50, Math.max(1, parseInt(q.limit || '10', 10) || 10));
  const where: string[] = ['1=1']; const binds: any[] = [];
  if (q.search) { where.push('(c.title LIKE ? OR u.name LIKE ?)'); binds.push(`%${q.search}%`, `%${q.search}%`); }
  if (q.status) { where.push('c.status=?'); binds.push(q.status); }
  const whereSql = where.join(' AND ');
  const totalRow: any = await c.env.DB.prepare(`SELECT COUNT(*) AS n FROM courses c JOIN users u ON u.id=c.instructor_id WHERE ${whereSql}`).bind(...binds).first();
  const rows = await c.env.DB.prepare(`${COURSE_SELECT} WHERE ${whereSql} ORDER BY c.created_at DESC LIMIT ? OFFSET ?`).bind(...binds, limit, (page - 1) * limit).all();
  return c.json({ data: decorate(rows.results as any[]), page, limit, total: totalRow.n, pages: Math.max(1, Math.ceil(totalRow.n / limit)) });
});
app.get('/api/admin/enrollments', requireAdmin, async (c) => {
  const q = c.req.query(); const page = Math.max(1, parseInt(q.page || '1', 10) || 1); const limit = Math.min(50, Math.max(1, parseInt(q.limit || '10', 10) || 10));
  const where: string[] = ['1=1']; const binds: any[] = [];
  if (q.search) { where.push('(u.name LIKE ? OR u.email LIKE ? OR co.title LIKE ?)'); const s = `%${q.search}%`; binds.push(s, s, s); }
  const whereSql = where.join(' AND ');
  const totalRow: any = await c.env.DB.prepare(`SELECT COUNT(*) AS n FROM enrollments e JOIN users u ON u.id=e.user_id JOIN courses co ON co.id=e.course_id WHERE ${whereSql}`).bind(...binds).first();
  const rows = await c.env.DB.prepare(`SELECT e.id,e.enrolled_at,e.completed_at,u.name AS student_name,u.email AS student_email,co.title AS course_title,co.price,
    (SELECT COUNT(*) FROM lessons WHERE course_id=co.id) AS total_lessons,
    (SELECT COUNT(*) FROM lesson_progress WHERE user_id=u.id AND course_id=co.id) AS done_lessons
    FROM enrollments e JOIN users u ON u.id=e.user_id JOIN courses co ON co.id=e.course_id WHERE ${whereSql} ORDER BY e.enrolled_at DESC LIMIT ? OFFSET ?`).bind(...binds, limit, (page - 1) * limit).all();
  const data = (rows.results as any[]).map((r) => ({ ...r, progress_percent: r.total_lessons ? Math.round((r.done_lessons / r.total_lessons) * 100) : 0 }));
  return c.json({ data, page, limit, total: totalRow.n, pages: Math.max(1, Math.ceil(totalRow.n / limit)) });
});
app.delete('/api/admin/enrollments/:id', requireAdmin, async (c) => {
  const res = await c.env.DB.prepare('DELETE FROM enrollments WHERE id=?').bind(+c.req.param('id')).run();
  if (!res.meta.changes) return c.json({ error: 'Enrollment not found.' }, 404);
  return c.json({ ok: true, message: 'Enrollment removed.' });
});
app.post('/api/admin/categories', requireAdmin, async (c) => {
  const b = await body(c);
  if (!str(b.name, 2, 60)) return c.json({ error: 'Category name must be 2-60 characters.' }, 400);
  const res = await c.env.DB.prepare('INSERT INTO categories (name,slug,icon,description) VALUES (?,?,?,?)')
    .bind(b.name.trim(), slugify(b.name), str(b.icon, 1, 30) ? b.icon.trim() : 'book', (b.description || '').trim().slice(0, 500)).run().catch(() => null);
  if (!res) return c.json({ error: 'A category with this name already exists.' }, 409);
  return c.json({ id: Number(res.meta.last_row_id), message: 'Category created.' }, 201);
});
app.delete('/api/admin/categories/:id', requireAdmin, async (c) => {
  const inUse: any = await c.env.DB.prepare('SELECT COUNT(*) AS n FROM courses WHERE category_id=?').bind(+c.req.param('id')).first();
  if (inUse.n > 0) return c.json({ error: 'Category is used by courses and cannot be deleted.' }, 400);
  const res = await c.env.DB.prepare('DELETE FROM categories WHERE id=?').bind(+c.req.param('id')).run();
  if (!res.meta.changes) return c.json({ error: 'Category not found.' }, 404);
  return c.json({ ok: true, message: 'Category deleted.' });
});

app.notFound((c) => c.json({ error: 'Not found.' }, 404));
app.onError((err, c) => { console.error(err); return c.json({ error: 'Internal server error.' }, 500); });
export default app;
