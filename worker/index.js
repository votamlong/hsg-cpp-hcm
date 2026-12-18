import { handleGithubDbApi } from './githubRouter.js';
import {
  buildStudentsMap,
  createEmptyProgress,
  createInitialDb,
  sanitizeUser,
  todayStr
} from './githubDb.js';
import {
  analyzeTeamSelectionWithGemini,
  generateHsgProblemWithGemini,
  normalizeGeneratedProblem,
} from './geminiAi.js';

const encoder = new TextEncoder();
const decoder = new TextDecoder();

function corsHeaders(request) {
  const origin = request.headers.get('Origin') || '*';
  return {
    'Access-Control-Allow-Origin': origin,
    'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    'Access-Control-Allow-Private-Network': 'true',
  };
}

function jsonResponse(data, status = 200, request = null) {
  const headers = {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store, no-cache, must-revalidate',
    ...(request ? corsHeaders(request) : {}),
  };
  return new Response(JSON.stringify(data), { status, headers });
}

function bytesToHex(bytes) {
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

function hexToBytes(hex) {
  const out = new Uint8Array(hex.length / 2);
  for (let i = 0; i < out.length; i++) {
    out[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  }
  return out;
}

function base64UrlEncode(bytes) {
  let bin = '';
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function base64UrlDecode(str) {
  const pad = str.length % 4 === 0 ? '' : '='.repeat(4 - (str.length % 4));
  const bin = atob(str.replace(/-/g, '+').replace(/_/g, '/') + pad);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

async function hashPassword(password) {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const keyMat = await crypto.subtle.importKey('raw', encoder.encode(String(password)), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', salt, iterations: 10000, hash: 'SHA-256' },
    keyMat,
    256
  );
  return `pbkdf2:${bytesToHex(salt)}:${bytesToHex(new Uint8Array(bits))}`;
}

async function verifyPassword(password, stored) {
  if (!stored || !stored.startsWith('pbkdf2:')) return false;
  const [, saltHex, hashHex] = stored.split(':');
  const salt = hexToBytes(saltHex);
  const keyMat = await crypto.subtle.importKey('raw', encoder.encode(String(password)), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', salt, iterations: 10000, hash: 'SHA-256' },
    keyMat,
    256
  );
  return bytesToHex(new Uint8Array(bits)) === hashHex;
}

async function signJwt(payload, secret) {
  const header = base64UrlEncode(encoder.encode(JSON.stringify({ alg: 'HS256', typ: 'JWT' })));
  const body = base64UrlEncode(
    encoder.encode(JSON.stringify({ ...payload, exp: Math.floor(Date.now() / 1000) + 7 * 86400 }))
  );
  const data = `${header}.${body}`;
  const key = await crypto.subtle.importKey('raw', encoder.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const sig = await crypto.subtle.sign('HMAC', key, encoder.encode(data));
  return `${data}.${base64UrlEncode(new Uint8Array(sig))}`;
}

async function verifyJwt(token, secret) {
  const parts = String(token || '').split('.');
  if (parts.length !== 3) throw new Error('Invalid token');
  const [header, body, sig] = parts;
  const key = await crypto.subtle.importKey('raw', encoder.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['verify']);
  const valid = await crypto.subtle.verify('HMAC', key, base64UrlDecode(sig), encoder.encode(`${header}.${body}`));
  if (!valid) throw new Error('Invalid signature');
  const payload = JSON.parse(decoder.decode(base64UrlDecode(body)));
  if (payload.exp && payload.exp < Math.floor(Date.now() / 1000)) throw new Error('Token expired');
  return payload;
}

const DEFAULT_JWT_SECRET = 'hsg-cpp-hcm-cloudflare-secret-2026';

function getJwtSecret(env) {
  return env.JWT_SECRET || DEFAULT_JWT_SECRET;
}

async function getAuthUser(request, env) {
  const auth = request.headers.get('Authorization') || '';
  if (!auth.startsWith('Bearer ')) return null;
  try {
    return await verifyJwt(auth.slice(7), getJwtSecret(env));
  } catch {
    return null;
  }
}

// =========================================================================
// CLOUDFLARE D1 SCHEMA & SEED
// =========================================================================
let d1Initialized = false;

async function ensureD1Ready(db) {
  if (d1Initialized) return;
  await db
    .prepare(
      `CREATE TABLE IF NOT EXISTS users (
        username TEXT PRIMARY KEY,
        password_hash TEXT NOT NULL,
        full_name TEXT NOT NULL,
        role TEXT NOT NULL DEFAULT 'student',
        school TEXT DEFAULT '',
        grade TEXT DEFAULT '',
        target TEXT DEFAULT '',
        progress_json TEXT NOT NULL,
        created_at TEXT DEFAULT CURRENT_TIMESTAMP
      )`
    )
    .run();

  await db
    .prepare(
      `CREATE TABLE IF NOT EXISTS custom_problems (
        id TEXT PRIMARY KEY,
        data_json TEXT NOT NULL,
        created_at TEXT DEFAULT CURRENT_TIMESTAMP
      )`
    )
    .run();

  const cntRow = await db.prepare('SELECT COUNT(*) as cnt FROM users').first();
  if (!cntRow || Number(cntRow.cnt) === 0) {
    const init = await createInitialDb(hashPassword);
    for (const u of Object.values(init.users)) {
      await db
        .prepare(
          'INSERT OR IGNORE INTO users (username, password_hash, full_name, role, school, grade, target, progress_json, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)'
        )
        .bind(
          u.username,
          u.passwordHash,
          u.fullName,
          u.role,
          u.school || '',
          u.grade || '',
          u.target || '',
          JSON.stringify(u.progress || createEmptyProgress()),
          u.createdAt
        )
        .run();
    }
  }
  d1Initialized = true;
}

function rowToUserObj(row) {
  if (!row) return null;
  let progress = createEmptyProgress();
  try {
    progress = { ...progress, ...JSON.parse(row.progress_json || '{}') };
  } catch {}
  return {
    username: row.username,
    fullName: row.full_name,
    role: row.role,
    school: row.school,
    grade: row.grade,
    target: row.target,
    createdAt: row.created_at,
    progress,
  };
}

async function getD1StudentsMap(db) {
  const res = await db.prepare("SELECT * FROM users WHERE role != 'teacher'").all();
  const map = {};
  for (const r of res.results || []) {
    const obj = rowToUserObj(r);
    map[obj.username] = obj;
  }
  return map;
}

async function getD1CustomProblems(db) {
  const res = await db.prepare('SELECT data_json FROM custom_problems ORDER BY created_at DESC').all();
  return (res.results || []).map((r) => JSON.parse(r.data_json));
}

// =========================================================================
// WORKER ENTRYPOINT
// =========================================================================
export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: corsHeaders(request) });
    }

    if (url.pathname.startsWith('/api/')) {
      const db = env.DB;
      const hasGithubDb = Boolean(env.GITHUB_TOKEN);
      const dbMode = db ? 'cloudflare-d1' : hasGithubDb ? 'github-db' : 'static-fallback';

      if (url.pathname === '/api/health') {
        return jsonResponse(
          {
            ok: true,
            service: 'HSG C++ THCS Cloudflare Worker',
            liveDb: Boolean(db || hasGithubDb),
            mode: dbMode,
            repo: hasGithubDb ? env.GITHUB_DB_REPO || 'votamlong/hsg-cpp-db' : null,
            hasServerGeminiKey: Boolean(env.GEMINI_API_KEY),
            timestamp: new Date().toISOString(),
          },
          200,
          request
        );
      }

      if (!db && hasGithubDb) {
        try {
          const secret = getJwtSecret(env);
          const authUser = await getAuthUser(request, env);
          return await handleGithubDbApi({
            request,
            env,
            url,
            authUser,
            secret,
            hashPassword,
            verifyPassword,
            signJwt,
            jsonResponse,
          });
        } catch (err) {
          return jsonResponse({ error: err.message || 'Lỗi GitHub DB.' }, 500, request);
        }
      }

      if (!db) {
        return jsonResponse(
          {
            error: 'Chưa gắn Database (Cloudflare D1 DB hoặc Secret GITHUB_TOKEN) cho Worker.',
            needsDbBinding: true,
          },
          503,
          request
        );
      }

      // ---- CLOUDFLARE D1 HANDLERS ----
      try {
        await ensureD1Ready(db);
        const secret = getJwtSecret(env);
        const authUser = await getAuthUser(request, env);
        const pathname = url.pathname;
        const method = request.method;

        if (pathname === '/api/auth/register' && method === 'POST') {
          const body = await request.json();
          const cleanUser = String(body.username || '')
            .trim()
            .toLowerCase()
            .replace(/[^a-z0-9_.-]/g, '');
          const fullName = String(body.fullName || '').trim();
          const password = String(body.password || '');
          const role = body.role === 'teacher' ? 'teacher' : 'student';

          if (cleanUser.length < 3) {
            return jsonResponse(
              { error: 'Tên đăng nhập cần ít nhất 3 ký tự (chữ không dấu, số hoặc dấu gạch dưới).' },
              400,
              request
            );
          }
          if (password.length < 4) {
            return jsonResponse({ error: 'Mật khẩu cần ít nhất 4 ký tự.' }, 400, request);
          }
          if (fullName.length < 2) {
            return jsonResponse({ error: 'Vui lòng nhập họ và tên học sinh.' }, 400, request);
          }
          const exists = await db.prepare('SELECT username FROM users WHERE username = ?').bind(cleanUser).first();
          if (exists) {
            return jsonResponse({ error: 'Tên đăng nhập này đã tồn tại. Hãy chọn tên khác hoặc đăng nhập.' }, 409, request);
          }

          const passwordHash = await hashPassword(password);
          const progress = createEmptyProgress();
          const createdAt = new Date().toISOString();
          await db
            .prepare(
              'INSERT INTO users (username, password_hash, full_name, role, school, grade, target, progress_json, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)'
            )
            .bind(
              cleanUser,
              passwordHash,
              fullName,
              role,
              String(body.school || 'THCS TP.HCM').trim(),
              String(body.grade || 'Lớp 9').trim(),
              'Giải Ba TP.HCM',
              JSON.stringify(progress),
              createdAt
            )
            .run();

          const user = sanitizeUser({
            username: cleanUser,
            fullName,
            role,
            school: String(body.school || 'THCS TP.HCM').trim(),
            grade: String(body.grade || 'Lớp 9').trim(),
            target: 'Giải Ba TP.HCM',
            createdAt,
            progress,
          });
          const token = await signJwt({ username: user.username, role: user.role }, secret);
          const students = role === 'teacher' ? await getD1StudentsMap(db) : null;
          return jsonResponse({ token, user, ...(students ? { students } : {}) }, 201, request);
        }

        if (pathname === '/api/auth/login' && method === 'POST') {
          const body = await request.json();
          const cleanUser = String(body.username || '').trim().toLowerCase();
          const password = String(body.password || '');
          const row = await db.prepare('SELECT * FROM users WHERE username = ?').bind(cleanUser).first();
          if (!row || !(await verifyPassword(password, row.password_hash))) {
            return jsonResponse({ error: 'Sai tên đăng nhập hoặc mật khẩu.' }, 401, request);
          }
          const user = rowToUserObj(row);
          const today = todayStr();
          if (!user.progress.studyDays.includes(today)) {
            user.progress.studyDays = [...user.progress.studyDays, today];
            await db.prepare('UPDATE users SET progress_json = ? WHERE username = ?').bind(JSON.stringify(user.progress), cleanUser).run();
          }
          const token = await signJwt({ username: user.username, role: user.role }, secret);
          const students = user.role === 'teacher' ? await getD1StudentsMap(db) : null;
          const customProblems = await getD1CustomProblems(db);
          return jsonResponse({ token, user, customProblems, ...(students ? { students } : {}) }, 200, request);
        }

        if (pathname === '/api/auth/me' && method === 'GET') {
          if (!authUser) return jsonResponse({ error: 'Vui lòng đăng nhập.' }, 401, request);
          const row = await db.prepare('SELECT * FROM users WHERE username = ?').bind(authUser.username).first();
          if (!row) return jsonResponse({ error: 'Không tìm thấy tài khoản.' }, 401, request);
          const user = rowToUserObj(row);
          const students = user.role === 'teacher' ? await getD1StudentsMap(db) : null;
          const customProblems = await getD1CustomProblems(db);
          return jsonResponse({ user, customProblems, ...(students ? { students } : {}) }, 200, request);
        }

        if (pathname === '/api/auth/change-password' && method === 'POST') {
          if (!authUser) return jsonResponse({ error: 'Vui lòng đăng nhập.' }, 401, request);
          const { currentPassword, newPassword } = await request.json();
          if (!currentPassword || !newPassword) {
            return jsonResponse({ error: 'Vui lòng nhập đầy đủ mật khẩu hiện tại và mật khẩu mới.' }, 400, request);
          }
          if (String(newPassword).length < 4) {
            return jsonResponse({ error: 'Mật khẩu mới phải có ít nhất 4 ký tự.' }, 400, request);
          }
          const row = await db.prepare('SELECT username, password_hash FROM users WHERE username = ?').bind(authUser.username).first();
          if (!row) return jsonResponse({ error: 'Không tìm thấy tài khoản.' }, 404, request);
          if (!(await verifyPassword(String(currentPassword), row.password_hash))) {
            return jsonResponse({ error: 'Mật khẩu hiện tại không đúng.' }, 401, request);
          }
          const nextHash = await hashPassword(String(newPassword));
          await db.prepare('UPDATE users SET password_hash = ? WHERE username = ?').bind(nextHash, authUser.username).run();
          return jsonResponse({ message: 'Đã đổi mật khẩu thành công!' }, 200, request);
        }

        if (pathname === '/api/progress' && method === 'PUT') {
          if (!authUser) return jsonResponse({ error: 'Vui lòng đăng nhập.' }, 401, request);
          const { progress } = await request.json();
          if (!progress || typeof progress !== 'object') {
            return jsonResponse({ error: 'Dữ liệu tiến độ không hợp lệ.' }, 400, request);
          }
          const row = await db.prepare('SELECT * FROM users WHERE username = ?').bind(authUser.username).first();
          if (!row) return jsonResponse({ error: 'Không tìm thấy tài khoản.' }, 404, request);
          const mergedProg = { ...createEmptyProgress(), ...progress };
          const today = todayStr();
          if (!mergedProg.studyDays.includes(today)) mergedProg.studyDays = [...mergedProg.studyDays, today];
          await db.prepare('UPDATE users SET progress_json = ? WHERE username = ?').bind(JSON.stringify(mergedProg), authUser.username).run();
          const updated = { ...rowToUserObj(row), progress: mergedProg };
          return jsonResponse({ ok: true, user: updated }, 200, request);
        }

        if (pathname === '/api/teacher/students' && method === 'GET') {
          if (!authUser || authUser.role !== 'teacher') {
            return jsonResponse({ error: 'Chỉ giáo viên mới có quyền xem danh sách đội tuyển.' }, 403, request);
          }
          return jsonResponse({ students: await getD1StudentsMap(db) }, 200, request);
        }

        if (pathname === '/api/teacher/import-reports' && method === 'POST') {
          if (!authUser || authUser.role !== 'teacher') {
            return jsonResponse({ error: 'Chỉ giáo viên mới có quyền nhập báo cáo.' }, 403, request);
          }
          const { reports } = await request.json();
          const list = Array.isArray(reports) ? reports : [];
          const defaultHash = await hashPassword('123456');
          let importedCount = 0;
          for (const obj of list) {
            if (obj?.format === 'HSG_CPP_HCM_STUDENT_REPORT_V1' && obj.student?.username) {
              const uname = String(obj.student.username).trim().toLowerCase();
              const existing = await db.prepare('SELECT * FROM users WHERE username = ?').bind(uname).first();
              await db
                .prepare(
                  'INSERT OR REPLACE INTO users (username, password_hash, full_name, role, school, grade, target, progress_json, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)'
                )
                .bind(
                  uname,
                  existing?.password_hash || defaultHash,
                  obj.student.fullName || uname,
                  existing?.role || 'student',
                  obj.student.school || '',
                  obj.student.grade || '',
                  obj.student.target || 'Giải Ba TP.HCM',
                  JSON.stringify(obj.student.progress || createEmptyProgress()),
                  obj.student.createdAt || new Date().toISOString()
                )
                .run();
              importedCount += 1;
            }
          }
          return jsonResponse({ importedCount, students: await getD1StudentsMap(db) }, 200, request);
        }

        const resetMatch = pathname.match(/^\/api\/teacher\/students\/([^/]+)\/reset-password$/);
        if (resetMatch && method === 'POST') {
          if (!authUser || authUser.role !== 'teacher') {
            return jsonResponse({ error: 'Chỉ giáo viên mới có quyền đặt lại mật khẩu.' }, 403, request);
          }
          const targetUsername = decodeURIComponent(resetMatch[1]).trim().toLowerCase();
          const { newPassword } = await request.json();
          if (!newPassword || String(newPassword).length < 4) {
            return jsonResponse({ error: 'Mật khẩu mới phải có ít nhất 4 ký tự.' }, 400, request);
          }
          const st = await db.prepare('SELECT username, full_name, role FROM users WHERE username = ?').bind(targetUsername).first();
          if (!st || st.role === 'teacher') {
            return jsonResponse({ error: 'Không tìm thấy tài khoản học sinh.' }, 404, request);
          }
          const nextHash = await hashPassword(String(newPassword));
          await db.prepare('UPDATE users SET password_hash = ? WHERE username = ?').bind(nextHash, targetUsername).run();
          return jsonResponse(
            { message: `Đã đặt lại mật khẩu cho học sinh ${st.full_name} (@${st.username}).` },
            200,
            request
          );
        }

        // TEACHER: MULTI-TEACHER ACCOUNT MANAGEMENT
        if (pathname === '/api/teacher/teachers' && method === 'GET') {
          if (!authUser || authUser.role !== 'teacher') {
            return jsonResponse({ error: 'Chỉ giáo viên mới xem được danh sách giáo viên.' }, 403, request);
          }
          const resRows = await db.prepare("SELECT * FROM users WHERE role = 'teacher'").all();
          const teachers = (resRows.results || []).map((r) => rowToUserObj(r));
          return jsonResponse({ teachers }, 200, request);
        }

        if (pathname === '/api/teacher/teachers' && method === 'POST') {
          if (!authUser || authUser.role !== 'teacher') {
            return jsonResponse({ error: 'Chỉ giáo viên mới có quyền thêm tài khoản giáo viên.' }, 403, request);
          }
          const body = await request.json();
          const cleanUser = String(body.username || '')
            .trim()
            .toLowerCase()
            .replace(/[^a-z0-9_.-]/g, '');
          const fullName = String(body.fullName || '').trim();
          const password = String(body.password || '');
          if (cleanUser.length < 3) {
            return jsonResponse({ error: 'Tên đăng nhập giáo viên cần ít nhất 3 ký tự (chữ không dấu, số, _ . -).' }, 400, request);
          }
          if (fullName.length < 2) {
            return jsonResponse({ error: 'Vui lòng nhập đầy đủ Họ và tên giáo viên.' }, 400, request);
          }
          if (password.length < 4) {
            return jsonResponse({ error: 'Mật khẩu khởi tạo cần ít nhất 4 ký tự.' }, 400, request);
          }
          const exists = await db.prepare('SELECT username FROM users WHERE username = ?').bind(cleanUser).first();
          if (exists) return jsonResponse({ error: 'Tên đăng nhập này đã tồn tại.' }, 409, request);

          const passwordHash = await hashPassword(password);
          const progress = createEmptyProgress();
          const createdAt = new Date().toISOString();
          const school = String(body.school || 'THCS TP.HCM').trim();
          const grade = String(body.grade || 'GV phụ trách').trim();
          await db
            .prepare(
              'INSERT INTO users (username, password_hash, full_name, role, school, grade, target, progress_json, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)'
            )
            .bind(cleanUser, passwordHash, fullName, 'teacher', school, grade, 'Giải Ba TP.HCM', JSON.stringify(progress), createdAt)
            .run();
          const teacher = sanitizeUser({ username: cleanUser, fullName, role: 'teacher', school, grade, target: 'Giải Ba TP.HCM', createdAt, progress });
          return jsonResponse(
            { message: `Đã tạo tài khoản giáo viên ${teacher.fullName} (@${teacher.username}).`, teacher },
            201,
            request
          );
        }

        const resetTeaMatch = pathname.match(/^\/api\/teacher\/teachers\/([^/]+)\/reset-password$/);
        if (resetTeaMatch && method === 'POST') {
          if (!authUser || authUser.role !== 'teacher') {
            return jsonResponse({ error: 'Chỉ giáo viên mới có quyền đặt lại mật khẩu.' }, 403, request);
          }
          const targetUsername = decodeURIComponent(resetTeaMatch[1]).trim().toLowerCase();
          const { newPassword } = await request.json();
          if (!newPassword || String(newPassword).length < 4) {
            return jsonResponse({ error: 'Mật khẩu mới phải có ít nhất 4 ký tự.' }, 400, request);
          }
          const t = await db.prepare('SELECT username, full_name, role FROM users WHERE username = ?').bind(targetUsername).first();
          if (!t || t.role !== 'teacher') return jsonResponse({ error: 'Không tìm thấy tài khoản giáo viên.' }, 404, request);
          const nextHash = await hashPassword(String(newPassword));
          await db.prepare('UPDATE users SET password_hash = ? WHERE username = ?').bind(nextHash, targetUsername).run();
          return jsonResponse({ message: `Đã đặt lại mật khẩu cho giáo viên ${t.full_name} (@${t.username}).` }, 200, request);
        }

        const delTeaMatch = pathname.match(/^\/api\/teacher\/teachers\/([^/]+)$/);
        if (delTeaMatch && method === 'DELETE') {
          if (!authUser || authUser.role !== 'teacher') {
            return jsonResponse({ error: 'Chỉ giáo viên mới có quyền xóa tài khoản giáo viên.' }, 403, request);
          }
          const targetUsername = decodeURIComponent(delTeaMatch[1]).trim().toLowerCase();
          if (targetUsername === authUser.username) {
            return jsonResponse({ error: 'Không thể tự xóa tài khoản đang đăng nhập.' }, 400, request);
          }
          if (targetUsername === 'giaovien') {
            return jsonResponse({ error: 'Không thể xóa tài khoản giáo viên quản trị gốc (giaovien).' }, 400, request);
          }
          const t = await db.prepare('SELECT username, role FROM users WHERE username = ?').bind(targetUsername).first();
          if (!t || t.role !== 'teacher') return jsonResponse({ error: 'Không tìm thấy tài khoản giáo viên.' }, 404, request);
          await db.prepare('DELETE FROM users WHERE username = ?').bind(targetUsername).run();
          return jsonResponse({ ok: true, message: `Đã xóa tài khoản giáo viên @${targetUsername}.` }, 200, request);
        }

        // CUSTOM / AI PROBLEMS & GEMINI AI ON D1
        if (pathname === '/api/problems' && method === 'GET') {
          return jsonResponse({ problems: await getD1CustomProblems(db) }, 200, request);
        }

        if (pathname === '/api/teacher/problems' && method === 'POST') {
          if (!authUser || authUser.role !== 'teacher') {
            return jsonResponse({ error: 'Chỉ giáo viên mới có quyền giao bài tập mới.' }, 403, request);
          }
          const body = await request.json();
          const problem = normalizeGeneratedProblem(body.problem || body);
          problem.createdBy = authUser.username;
          await db
            .prepare('INSERT OR REPLACE INTO custom_problems (id, data_json, created_at) VALUES (?, ?, CURRENT_TIMESTAMP)')
            .bind(problem.id, JSON.stringify(problem))
            .run();
          const problems = await getD1CustomProblems(db);
          return jsonResponse({ message: `Đã giao bài tập ${problem.id} — ${problem.title} cho cả lớp!`, problem, problems }, 201, request);
        }

        const delProbMatch = pathname.match(/^\/api\/teacher\/problems\/([^/]+)$/);
        if (delProbMatch && method === 'DELETE') {
          if (!authUser || authUser.role !== 'teacher') {
            return jsonResponse({ error: 'Chỉ giáo viên mới có quyền xóa bài tập.' }, 403, request);
          }
          const probId = decodeURIComponent(delProbMatch[1]).toUpperCase();
          await db.prepare('DELETE FROM custom_problems WHERE id = ?').bind(probId).run();
          return jsonResponse({ ok: true, problems: await getD1CustomProblems(db) }, 200, request);
        }

        if (pathname === '/api/teacher/ai/generate-problem' && method === 'POST') {
          if (!authUser || authUser.role !== 'teacher') {
            return jsonResponse({ error: 'Chỉ giáo viên mới có quyền dùng trợ lý AI soạn đề.' }, 403, request);
          }
          const body = await request.json();
          const res = await generateHsgProblemWithGemini({
            apiKey: String(body.apiKey || env.GEMINI_API_KEY || '').trim(),
            model: body.model || 'gemini-4-hydrogen',
            topic: body.topic,
            difficulty: body.difficulty,
            numTests: body.numTests,
            promptNote: body.promptNote,
          });
          return jsonResponse(res, 200, request);
        }

        if (pathname === '/api/teacher/ai/analyze-students' && method === 'POST') {
          if (!authUser || authUser.role !== 'teacher') {
            return jsonResponse({ error: 'Chỉ giáo viên mới có quyền phân tích tuyển chọn.' }, 403, request);
          }
          const body = await request.json();
          const res = await analyzeTeamSelectionWithGemini({
            apiKey: String(body.apiKey || env.GEMINI_API_KEY || '').trim(),
            model: body.model || 'gemini-4-hydrogen',
            studentSummaries: body.studentSummaries || [],
            quotaCount: body.quotaCount || 5,
            customNotes: body.customNotes || '',
          });
          return jsonResponse(res, 200, request);
        }

        return jsonResponse({ error: 'API endpoint not found' }, 404, request);
      } catch (err) {
        return jsonResponse({ error: err.message || 'Lỗi máy chủ Cloudflare Worker.' }, 500, request);
      }
    }

    if (env.ASSETS) {
      const resp = await env.ASSETS.fetch(request);
      const ct = resp.headers.get('content-type') || '';
      if (ct.includes('text/html')) {
        const nextHeaders = new Headers(resp.headers);
        nextHeaders.set('Cache-Control', 'no-cache, must-revalidate');
        return new Response(resp.body, { status: resp.status, statusText: resp.statusText, headers: nextHeaders });
      }
      return resp;
    }
    return new Response('Not found', { status: 404 });
  },
};
