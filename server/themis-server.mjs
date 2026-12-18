import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { execFile, spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import crypto from 'node:crypto';
import {
  analyzeTeamSelectionWithGemini,
  generateHsgProblemWithGemini,
  normalizeGeneratedProblem,
} from '../worker/geminiAi.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');
const DIST_DIR = path.join(ROOT_DIR, 'dist');
const DATA_DIR = path.join(__dirname, 'data');
const STORE_PATH = path.join(DATA_DIR, 'store.json');

const PORT = Number(process.env.THEMIS_PORT || 3001);

const GPP_CANDIDATES = [
  process.env.GPP_PATH,
  'C:\\Program Files (x86)\\Dev-Cpp\\MinGW64\\bin\\g++.exe',
  'C:\\Program Files\\CodeBlocks\\MinGW\\bin\\g++.exe',
  'C:\\MinGW\\bin\\g++.exe',
  'C:\\msys64\\ucrt64\\bin\\g++.exe',
  'C:\\msys64\\mingw64\\bin\\g++.exe',
  'C:\\TDM-GCC-64\\bin\\g++.exe',
  'g++',
].filter(Boolean);

function detectGpp() {
  for (const candidate of GPP_CANDIDATES) {
    if (candidate === 'g++') {
      return candidate;
    }
    if (fs.existsSync(candidate)) {
      return candidate;
    }
  }
  return null;
}

const GPP_PATH = detectGpp();
let GPP_VERSION = 'Không tìm thấy g++';
let GPP_STD = '-std=c++11';

if (GPP_PATH) {
  execFile(GPP_PATH, ['--version'], { timeout: 5000 }, (err, stdout) => {
    if (!err && stdout) {
      GPP_VERSION = stdout.split(/\r?\n/)[0].trim();
      const m = GPP_VERSION.match(/(\d+)\.(\d+)/);
      if (m) {
        const major = Number(m[1]);
        if (major >= 8) GPP_STD = '-std=c++17';
        else if (major >= 5) GPP_STD = '-std=c++14';
        else GPP_STD = '-std=c++11';
      }
    }
  });
}

function ensureDataDir() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

function readStore() {
  ensureDataDir();
  if (!fs.existsSync(STORE_PATH)) {
    return null;
  }
  try {
    return JSON.parse(fs.readFileSync(STORE_PATH, 'utf8'));
  } catch {
    return null;
  }
}

function writeStore(data) {
  ensureDataDir();
  fs.writeFileSync(STORE_PATH, JSON.stringify(data, null, 2), 'utf8');
}

function normalizeOutput(str) {
  return String(str || '')
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .split('\n')
    .map((line) => line.replace(/[ \t]+$/g, ''))
    .join('\n')
    .trim();
}

function explainCompilerErrors(stderr) {
  const hints = [];
  const lower = (stderr || '').toLowerCase();
  if (lower.includes("expected ';'") || lower.includes("expected ',' or ';'")) {
    hints.push('Thiếu dấu chấm phẩy (;) ở cuối câu lệnh trước dòng báo lỗi.');
  }
  if (lower.includes('was not declared in this scope')) {
    hints.push('Biến hoặc hàm chưa được khai báo (hoặc gõ sai tên / quên #include thư viện hoặc quên `using namespace std;`).');
  }
  if (lower.includes("expected '}' at end of input") || lower.includes("expected '}'")) {
    hints.push('Thiếu dấu ngoặc nhọn đóng `}` của hàm hoặc vòng lặp.');
  }
  if (lower.includes('no match for operator>>') || lower.includes('no match for operator<<')) {
    hints.push('Sai hướng toán tử nhập xuất: dùng `cin >> x` để nhập và `cout << x` để xuất.');
  }
  if (lower.includes('redefinition of') || lower.includes('redeclaration of')) {
    hints.push('Khai báo trùng tên biến hoặc hàm trong cùng một phạm vi.');
  }
  if (lower.includes('cannot convert') || lower.includes('invalid conversion')) {
    hints.push('Sai kiểu dữ liệu khi gán hoặc truyền tham số cho hàm (ví dụ truyền string vào int).');
  }
  if (hints.length === 0 && stderr) {
    hints.push('Đọc số dòng (ví dụ `main.cpp:12:5`) trong thông báo lỗi để kiểm tra cú pháp tại dòng đó và dòng ngay phía trên.');
  }
  return hints;
}

function compileCpp(sourceCode, workDir) {
  return new Promise((resolve) => {
    const srcPath = path.join(workDir, 'main.cpp');
    const exePath = path.join(workDir, process.platform === 'win32' ? 'main.exe' : 'main');
    fs.writeFileSync(srcPath, sourceCode, 'utf8');

    const args = ['-O2', GPP_STD, srcPath, '-o', exePath];
    const t0 = performance.now();
    const gppDir = GPP_PATH && GPP_PATH !== 'g++' ? path.dirname(GPP_PATH) : '';
    const env = gppDir ? { ...process.env, PATH: `${gppDir}${path.delimiter}${process.env.PATH || ''}` } : process.env;
    execFile(GPP_PATH, args, { cwd: workDir, env, timeout: 15000, maxBuffer: 2 * 1024 * 1024 }, (err, stdout, stderr) => {
      const compileMs = Math.round(performance.now() - t0);
      if (err) {
        resolve({
          ok: false,
          compileMs,
          stderr: stderr || err.message,
          hints: explainCompilerErrors(stderr || err.message),
        });
      } else {
        resolve({
          ok: true,
          compileMs,
          exePath,
          warnings: stderr || '',
        });
      }
    });
  });
}

function runSingleTest(exePath, workDir, testIndex, input, fileName, timeLimitMs = 1000) {
  return new Promise((resolve) => {
    const runDir = path.join(workDir, `run_${testIndex}`);
    fs.mkdirSync(runDir, { recursive: true });

    const cleanName = (fileName || 'BAI').replace(/[^A-Za-z0-9_]/g, '').toUpperCase() || 'BAI';
    const inpPath = path.join(runDir, `${cleanName}.INP`);
    const outPath = path.join(runDir, `${cleanName}.OUT`);
    const outPathLower = path.join(runDir, `${cleanName.toLowerCase()}.out`);

    fs.writeFileSync(inpPath, input ?? '', 'utf8');

    const t0 = performance.now();
    let stdout = '';
    let stderr = '';
    let timedOut = false;
    let finished = false;

    const gppDir = GPP_PATH && GPP_PATH !== 'g++' ? path.dirname(GPP_PATH) : '';
    const env = gppDir ? { ...process.env, PATH: `${gppDir}${path.delimiter}${process.env.PATH || ''}` } : process.env;
    const child = spawn(exePath, [], {
      cwd: runDir,
      env,
      windowsHide: true,
    });

    const timer = setTimeout(() => {
      if (!finished) {
        timedOut = true;
        try {
          child.kill('SIGKILL');
        } catch {
          // ignore
        }
      }
    }, Math.max(200, Number(timeLimitMs) || 1000));

    child.stdout.on('data', (chunk) => {
      if (stdout.length < 512 * 1024) stdout += chunk.toString('utf8');
    });

    child.stderr.on('data', (chunk) => {
      if (stderr.length < 128 * 1024) stderr += chunk.toString('utf8');
    });

    child.on('error', (err) => {
      if (finished) return;
      finished = true;
      clearTimeout(timer);
      resolve({
        verdict: 'RTE',
        timeMs: Math.round(performance.now() - t0),
        output: '',
        stderr: err.message,
        ioMode: 'unknown',
      });
    });

    child.on('close', (code, signal) => {
      if (finished) return;
      finished = true;
      clearTimeout(timer);
      const elapsed = Math.round(performance.now() - t0);

      if (timedOut) {
        resolve({
          verdict: 'TLE',
          timeMs: Math.max(elapsed, timeLimitMs),
          output: '',
          stderr: `Quá thời gian cho phép (${(timeLimitMs / 1000).toFixed(2)}s)`,
          ioMode: 'timeout',
        });
        return;
      }

      if (code !== 0 || signal) {
        resolve({
          verdict: 'RTE',
          timeMs: elapsed,
          output: '',
          stderr: stderr || `Chương trình dừng bất thường (mã thoát ${code ?? signal}). Kiểm tra chia cho 0 hoặc tràn mảng!`,
          ioMode: 'error',
        });
        return;
      }

      let finalOutput = stdout;
      let ioMode = 'stdio';
      if (fs.existsSync(outPath)) {
        const fileOut = fs.readFileSync(outPath, 'utf8');
        if (fileOut.length > 0 || stdout.trim().length === 0) {
          finalOutput = fileOut;
          ioMode = `file (${cleanName}.OUT)`;
        }
      } else if (fs.existsSync(outPathLower)) {
        const fileOut = fs.readFileSync(outPathLower, 'utf8');
        if (fileOut.length > 0 || stdout.trim().length === 0) {
          finalOutput = fileOut;
          ioMode = `file (${cleanName.toLowerCase()}.out)`;
        }
      }

      resolve({
        verdict: 'OK',
        timeMs: elapsed,
        output: finalOutput,
        stderr,
        ioMode,
      });
    });

    child.stdin.on('error', () => {});
    try {
      child.stdin.write(input ?? '');
      child.stdin.end();
    } catch {
      // process may have exited immediately
    }
  });
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', (chunk) => {
      raw += chunk.toString('utf8');
      if (raw.length > 5 * 1024 * 1024) {
        reject(new Error('Payload quá lớn'));
        req.destroy();
      }
    });
    req.on('end', () => {
      try {
        resolve(raw ? JSON.parse(raw) : {});
      } catch (e) {
        reject(e);
      }
    });
    req.on('error', reject);
  });
}

function sendJson(res, statusCode, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store, no-cache, must-revalidate',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
  });
  res.end(body);
}

const LOCAL_JWT_SECRET = process.env.JWT_SECRET || 'hsg-cpp-hcm-local-secret-2026';

function hashPasswordLocal(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.pbkdf2Sync(String(password), Buffer.from(salt, 'hex'), 10000, 32, 'sha256').toString('hex');
  return `pbkdf2:${salt}:${hash}`;
}

function verifyPasswordLocal(password, stored) {
  if (!stored) return false;
  if (!stored.startsWith('pbkdf2:')) return String(password) === String(stored);
  const [, saltHex, hashHex] = stored.split(':');
  const derived = crypto.pbkdf2Sync(String(password), Buffer.from(saltHex, 'hex'), 10000, 32, 'sha256').toString('hex');
  return derived === hashHex;
}

function signJwtLocal(payload) {
  const h = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url');
  const b = Buffer.from(JSON.stringify({ ...payload, exp: Math.floor(Date.now() / 1000) + 7 * 86400 })).toString('base64url');
  const sig = crypto.createHmac('sha256', LOCAL_JWT_SECRET).update(`${h}.${b}`).digest('base64url');
  return `${h}.${b}.${sig}`;
}

function getLocalAuthUser(req) {
  const auth = req.headers.authorization || '';
  if (!auth.startsWith('Bearer ')) return null;
  const parts = auth.slice(7).split('.');
  if (parts.length !== 3) return null;
  const expected = crypto.createHmac('sha256', LOCAL_JWT_SECRET).update(`${parts[0]}.${parts[1]}`).digest('base64url');
  if (expected !== parts[2]) return null;
  try {
    const payload = JSON.parse(Buffer.from(parts[1], 'base64url').toString('utf8'));
    if (payload.exp && payload.exp < Math.floor(Date.now() / 1000)) return null;
    return payload;
  } catch {
    return null;
  }
}

function sanitizeLocalUser(u) {
  if (!u) return null;
  const { password: _p, passwordHash: _ph, ...rest } = u;
  return rest;
}

function getOrSeedLocalStore() {
  const existing = readStore();
  if (existing && existing.users) return existing;
  const nowIso = new Date().toISOString();
  const seeded = {
    version: 1,
    users: {
      giaovien: {
        username: 'giaovien',
        passwordHash: hashPasswordLocal('hsg2026'),
        fullName: 'Giáo viên Đội tuyển Tin học',
        role: 'teacher',
        school: 'THCS TP.HCM',
        grade: 'GV phụ trách',
        createdAt: nowIso,
        progress: { completedLessons: {}, lessonNotes: {}, decoderProgress: {}, problemScores: {}, submissions: [], examResults: {}, studyDays: [], codeDrafts: {} },
      },
      minhanh: {
        username: 'minhanh',
        passwordHash: hashPasswordLocal('123456'),
        fullName: 'Nguyễn Minh Anh (Mẫu)',
        role: 'student',
        school: 'THCS Bình Tân',
        grade: 'Lớp 9A1',
        target: 'Giải Ba TP.HCM',
        createdAt: nowIso,
        progress: { completedLessons: {}, lessonNotes: {}, decoderProgress: {}, problemScores: {}, submissions: [], examResults: {}, studyDays: [], codeDrafts: {} },
      },
    },
  };
  writeStore(seeded);
  return seeded;
}

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
};

function serveStatic(req, res) {
  if (!fs.existsSync(DIST_DIR)) {
    res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Themis Local Judge Server đang chạy. Hãy mở giao diện web ở http://localhost:5173 hoặc chạy npm run build.');
    return;
  }
  const urlPath = (req.url || '/').split('?')[0];
  let filePath = path.join(DIST_DIR, urlPath === '/' ? 'index.html' : urlPath);
  if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
    filePath = path.join(DIST_DIR, 'index.html');
  }
  const ext = path.extname(filePath);
  res.writeHead(200, { 'Content-Type': MIME_TYPES[ext] || 'application/octet-stream' });
  fs.createReadStream(filePath).pipe(res);
}

const server = http.createServer(async (req, res) => {
  if (req.method === 'OPTIONS') {
    res.writeHead(204, {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    });
    res.end();
    return;
  }

  const url = (req.url || '').split('?')[0];

  if (url === '/api/health' && req.method === 'GET') {
    return sendJson(res, 200, {
      ok: Boolean(GPP_PATH),
      liveDb: true,
      mode: 'local-themis',
      storeMode: 'local-pc',
      hasServerGeminiKey: Boolean(process.env.GEMINI_API_KEY),
      compiler: GPP_PATH,
      gppVersion: GPP_VERSION,
      platform: process.platform,
    });
  }

  if (url === '/api/auth/register' && req.method === 'POST') {
    const body = await readJsonBody(req);
    const cleanUser = String(body.username || '').trim().toLowerCase().replace(/[^a-z0-9_.-]/g, '');
    const fullName = String(body.fullName || '').trim();
    const password = String(body.password || '');
    const role = body.role === 'teacher' ? 'teacher' : 'student';
    if (cleanUser.length < 3) return sendJson(res, 400, { error: 'Tên đăng nhập cần ít nhất 3 ký tự.' });
    if (password.length < 4) return sendJson(res, 400, { error: 'Mật khẩu cần ít nhất 4 ký tự.' });
    if (fullName.length < 2) return sendJson(res, 400, { error: 'Vui lòng nhập họ và tên.' });
    const st = getOrSeedLocalStore();
    if (st.users[cleanUser]) return sendJson(res, 409, { error: 'Tên đăng nhập này đã tồn tại.' });
    const newUser = {
      username: cleanUser,
      passwordHash: hashPasswordLocal(password),
      fullName,
      role,
      school: String(body.school || 'THCS TP.HCM').trim(),
      grade: String(body.grade || 'Lớp 9').trim(),
      target: 'Giải Ba TP.HCM',
      createdAt: new Date().toISOString(),
      progress: { completedLessons: {}, lessonNotes: {}, decoderProgress: {}, problemScores: {}, submissions: [], examResults: {}, studyDays: [], codeDrafts: {} },
    };
    st.users[cleanUser] = newUser;
    writeStore(st);
    const students = role === 'teacher' ? Object.fromEntries(Object.entries(st.users).filter(([, u]) => u.role !== 'teacher').map(([k, u]) => [k, sanitizeLocalUser(u)])) : undefined;
    return sendJson(res, 201, { token: signJwtLocal({ username: cleanUser, role }), user: sanitizeLocalUser(newUser), ...(students ? { students } : {}) });
  }

  if (url === '/api/auth/login' && req.method === 'POST') {
    const body = await readJsonBody(req);
    const cleanUser = String(body.username || '').trim().toLowerCase();
    const st = getOrSeedLocalStore();
    const user = st.users?.[cleanUser];
    if (!user || !verifyPasswordLocal(body.password || '', user.passwordHash || user.password)) {
      return sendJson(res, 401, { error: 'Sai tên đăng nhập hoặc mật khẩu.' });
    }
    const students = user.role === 'teacher' ? Object.fromEntries(Object.entries(st.users).filter(([, u]) => u.role !== 'teacher').map(([k, u]) => [k, sanitizeLocalUser(u)])) : undefined;
    return sendJson(res, 200, { token: signJwtLocal({ username: user.username, role: user.role }), user: sanitizeLocalUser(user), ...(students ? { students } : {}) });
  }

  if (url === '/api/auth/me' && req.method === 'GET') {
    const authUser = getLocalAuthUser(req);
    if (!authUser) return sendJson(res, 401, { error: 'Vui lòng đăng nhập.' });
    const st = getOrSeedLocalStore();
    const user = st.users?.[authUser.username];
    if (!user) return sendJson(res, 401, { error: 'Không tìm thấy tài khoản.' });
    const students = user.role === 'teacher' ? Object.fromEntries(Object.entries(st.users).filter(([, u]) => u.role !== 'teacher').map(([k, u]) => [k, sanitizeLocalUser(u)])) : undefined;
    return sendJson(res, 200, { user: sanitizeLocalUser(user), ...(students ? { students } : {}) });
  }

  if (url === '/api/auth/change-password' && req.method === 'POST') {
    const authUser = getLocalAuthUser(req);
    if (!authUser) return sendJson(res, 401, { error: 'Vui lòng đăng nhập.' });
    const { currentPassword, newPassword } = await readJsonBody(req);
    if (!currentPassword || !newPassword) return sendJson(res, 400, { error: 'Vui lòng nhập đầy đủ mật khẩu hiện tại và mật khẩu mới.' });
    if (String(newPassword).length < 4) return sendJson(res, 400, { error: 'Mật khẩu mới phải có ít nhất 4 ký tự.' });
    const st = getOrSeedLocalStore();
    const user = st.users?.[authUser.username];
    if (!user) return sendJson(res, 404, { error: 'Không tìm thấy tài khoản.' });
    if (!verifyPasswordLocal(currentPassword, user.passwordHash || user.password)) {
      return sendJson(res, 401, { error: 'Mật khẩu hiện tại không đúng.' });
    }
    user.passwordHash = hashPasswordLocal(newPassword);
    delete user.password;
    writeStore(st);
    return sendJson(res, 200, { message: 'Đã đổi mật khẩu thành công!' });
  }

  if (url === '/api/progress' && req.method === 'PUT') {
    const authUser = getLocalAuthUser(req);
    if (!authUser) return sendJson(res, 401, { error: 'Vui lòng đăng nhập.' });
    const { progress } = await readJsonBody(req);
    const st = getOrSeedLocalStore();
    const user = st.users?.[authUser.username];
    if (!user) return sendJson(res, 404, { error: 'Không tìm thấy tài khoản.' });
    user.progress = progress;
    writeStore(st);
    return sendJson(res, 200, { ok: true, user: sanitizeLocalUser(user) });
  }

  if (url === '/api/teacher/students' && req.method === 'GET') {
    const authUser = getLocalAuthUser(req);
    if (!authUser || authUser.role !== 'teacher') return sendJson(res, 403, { error: 'Chỉ giáo viên mới xem được.' });
    const st = getOrSeedLocalStore();
    const students = Object.fromEntries(Object.entries(st.users || {}).filter(([, u]) => u.role !== 'teacher').map(([k, u]) => [k, sanitizeLocalUser(u)]));
    return sendJson(res, 200, { students });
  }

  if (url === '/api/teacher/import-reports' && req.method === 'POST') {
    const authUser = getLocalAuthUser(req);
    if (!authUser || authUser.role !== 'teacher') return sendJson(res, 403, { error: 'Chỉ giáo viên mới nhập được.' });
    const { reports } = await readJsonBody(req);
    const st = getOrSeedLocalStore();
    let importedCount = 0;
    for (const obj of Array.isArray(reports) ? reports : []) {
      if (obj?.format === 'HSG_CPP_HCM_STUDENT_REPORT_V1' && obj.student?.username) {
        const uname = String(obj.student.username).trim().toLowerCase();
        const ex = st.users[uname];
        st.users[uname] = { ...(ex || {}), ...obj.student, username: uname, role: ex?.role || 'student', passwordHash: ex?.passwordHash || hashPasswordLocal('123456') };
        importedCount += 1;
      }
    }
    writeStore(st);
    const students = Object.fromEntries(Object.entries(st.users).filter(([, u]) => u.role !== 'teacher').map(([k, u]) => [k, sanitizeLocalUser(u)]));
    return sendJson(res, 200, { importedCount, students });
  }

  const localResetMatch = url.match(/^\/api\/teacher\/students\/([^/]+)\/reset-password$/);
  if (localResetMatch && req.method === 'POST') {
    const authUser = getLocalAuthUser(req);
    if (!authUser || authUser.role !== 'teacher') return sendJson(res, 403, { error: 'Chỉ giáo viên mới có quyền đặt lại mật khẩu.' });
    const targetUsername = decodeURIComponent(localResetMatch[1]).trim().toLowerCase();
    const { newPassword } = await readJsonBody(req);
    if (!newPassword || String(newPassword).length < 4) return sendJson(res, 400, { error: 'Mật khẩu mới phải có ít nhất 4 ký tự.' });
    const st = getOrSeedLocalStore();
    const target = st.users?.[targetUsername];
    if (!target || target.role === 'teacher') return sendJson(res, 404, { error: 'Không tìm thấy tài khoản học sinh.' });
    target.passwordHash = hashPasswordLocal(newPassword);
    delete target.password;
    writeStore(st);
    return sendJson(res, 200, { message: `Đã đặt lại mật khẩu cho học sinh ${target.fullName} (@${target.username}).` });
  }

  if (url === '/api/teacher/teachers' && req.method === 'GET') {
    const authUser = getLocalAuthUser(req);
    if (!authUser || authUser.role !== 'teacher') return sendJson(res, 403, { error: 'Chỉ giáo viên mới xem được.' });
    const st = getOrSeedLocalStore();
    const teachers = Object.values(st.users || {}).filter((u) => u.role === 'teacher').map(sanitizeLocalUser);
    return sendJson(res, 200, { teachers });
  }

  if (url === '/api/teacher/teachers' && req.method === 'POST') {
    const authUser = getLocalAuthUser(req);
    if (!authUser || authUser.role !== 'teacher') return sendJson(res, 403, { error: 'Chỉ giáo viên mới tạo được.' });
    const body = await readJsonBody(req);
    const cleanUser = String(body.username || '').trim().toLowerCase().replace(/[^a-z0-9_.-]/g, '');
    const fullName = String(body.fullName || '').trim();
    const password = String(body.password || '');
    if (cleanUser.length < 3) return sendJson(res, 400, { error: 'Tên đăng nhập tối thiểu 3 ký tự.' });
    if (fullName.length < 2) return sendJson(res, 400, { error: 'Vui lòng nhập họ và tên.' });
    if (password.length < 4) return sendJson(res, 400, { error: 'Mật khẩu khởi tạo tối thiểu 4 ký tự.' });
    const st = getOrSeedLocalStore();
    if (st.users[cleanUser]) return sendJson(res, 409, { error: 'Tên đăng nhập này đã tồn tại.' });
    const newTeacher = {
      username: cleanUser,
      passwordHash: hashPasswordLocal(password),
      fullName,
      role: 'teacher',
      school: String(body.school || 'THCS TP.HCM').trim(),
      grade: String(body.grade || 'GV phụ trách').trim(),
      createdAt: new Date().toISOString(),
      progress: { completedLessons: {}, lessonNotes: {}, decoderProgress: {}, problemScores: {}, submissions: [], examResults: {}, studyDays: [], codeDrafts: {} },
    };
    st.users[cleanUser] = newTeacher;
    writeStore(st);
    return sendJson(res, 201, { message: `Đã tạo tài khoản giáo viên ${fullName} (@${cleanUser}).`, teacher: sanitizeLocalUser(newTeacher) });
  }

  const localResetTeaMatch = url.match(/^\/api\/teacher\/teachers\/([^/]+)\/reset-password$/);
  if (localResetTeaMatch && req.method === 'POST') {
    const authUser = getLocalAuthUser(req);
    if (!authUser || authUser.role !== 'teacher') return sendJson(res, 403, { error: 'Chỉ giáo viên mới có quyền.' });
    const targetUsername = decodeURIComponent(localResetTeaMatch[1]).trim().toLowerCase();
    const { newPassword } = await readJsonBody(req);
    if (!newPassword || String(newPassword).length < 4) return sendJson(res, 400, { error: 'Mật khẩu mới tối thiểu 4 ký tự.' });
    const st = getOrSeedLocalStore();
    const target = st.users?.[targetUsername];
    if (!target || target.role !== 'teacher') return sendJson(res, 404, { error: 'Không tìm thấy tài khoản giáo viên.' });
    target.passwordHash = hashPasswordLocal(newPassword);
    delete target.password;
    writeStore(st);
    return sendJson(res, 200, { message: `Đã đặt lại mật khẩu cho giáo viên ${target.fullName} (@${target.username}).` });
  }

  const localDelTeaMatch = url.match(/^\/api\/teacher\/teachers\/([^/]+)$/);
  if (localDelTeaMatch && req.method === 'DELETE') {
    const authUser = getLocalAuthUser(req);
    if (!authUser || authUser.role !== 'teacher') return sendJson(res, 403, { error: 'Chỉ giáo viên mới có quyền.' });
    const targetUsername = decodeURIComponent(localDelTeaMatch[1]).trim().toLowerCase();
    if (targetUsername === authUser.username) return sendJson(res, 400, { error: 'Không thể tự xóa tài khoản đang đăng nhập.' });
    if (targetUsername === 'giaovien') return sendJson(res, 400, { error: 'Không thể xóa tài khoản giáo viên gốc (giaovien).' });
    const st = getOrSeedLocalStore();
    const target = st.users?.[targetUsername];
    if (!target || target.role !== 'teacher') return sendJson(res, 404, { error: 'Không tìm thấy tài khoản giáo viên.' });
    delete st.users[targetUsername];
    writeStore(st);
    return sendJson(res, 200, { ok: true, message: `Đã xóa tài khoản giáo viên @${targetUsername}.` });
  }

  if (url === '/api/problems' && req.method === 'GET') {
    const st = getOrSeedLocalStore();
    return sendJson(res, 200, { problems: st.customProblems || [] });
  }

  if (url === '/api/teacher/problems' && req.method === 'POST') {
    const authUser = getLocalAuthUser(req);
    if (!authUser || authUser.role !== 'teacher') return sendJson(res, 403, { error: 'Chỉ giáo viên mới có quyền giao bài.' });
    const body = await readJsonBody(req);
    const problem = normalizeGeneratedProblem(body.problem || body);
    problem.createdBy = authUser.username;
    const st = getOrSeedLocalStore();
    st.customProblems = (st.customProblems || []).filter((p) => p.id !== problem.id);
    st.customProblems.unshift(problem);
    writeStore(st);
    return sendJson(res, 201, { message: `Đã giao bài tập ${problem.id} — ${problem.title} cho cả lớp!`, problem, problems: st.customProblems });
  }

  const localDelProbMatch = url.match(/^\/api\/teacher\/problems\/([^/]+)$/);
  if (localDelProbMatch && req.method === 'DELETE') {
    const authUser = getLocalAuthUser(req);
    if (!authUser || authUser.role !== 'teacher') return sendJson(res, 403, { error: 'Chỉ giáo viên mới có quyền xóa bài.' });
    const probId = decodeURIComponent(localDelProbMatch[1]).toUpperCase();
    const st = getOrSeedLocalStore();
    st.customProblems = (st.customProblems || []).filter((p) => p.id !== probId);
    writeStore(st);
    return sendJson(res, 200, { ok: true, problems: st.customProblems });
  }

  if (url === '/api/teacher/ai/generate-problem' && req.method === 'POST') {
    const authUser = getLocalAuthUser(req);
    if (!authUser || authUser.role !== 'teacher') return sendJson(res, 403, { error: 'Chỉ giáo viên mới dùng được trợ lý AI.' });
    const body = await readJsonBody(req);
    try {
      const result = await generateHsgProblemWithGemini({
        apiKey: String(body.apiKey || process.env.GEMINI_API_KEY || '').trim(),
        model: body.model || 'gemini-4-hydrogen',
        topic: body.topic,
        difficulty: body.difficulty,
        numTests: body.numTests,
        promptNote: body.promptNote,
      });
      return sendJson(res, 200, result);
    } catch (e) {
      return sendJson(res, 400, { error: e.message });
    }
  }

  if (url === '/api/teacher/ai/analyze-students' && req.method === 'POST') {
    const authUser = getLocalAuthUser(req);
    if (!authUser || authUser.role !== 'teacher') return sendJson(res, 403, { error: 'Chỉ giáo viên mới dùng được phân tích AI.' });
    const body = await readJsonBody(req);
    try {
      const result = await analyzeTeamSelectionWithGemini({
        apiKey: String(body.apiKey || process.env.GEMINI_API_KEY || '').trim(),
        model: body.model || 'gemini-4-hydrogen',
        studentSummaries: body.studentSummaries || [],
        quotaCount: body.quotaCount || 5,
        customNotes: body.customNotes || '',
      });
      return sendJson(res, 200, result);
    } catch (e) {
      return sendJson(res, 400, { error: e.message });
    }
  }

  if (url === '/api/store' && req.method === 'GET') {
    return sendJson(res, 200, { data: readStore() });
  }

  if (url === '/api/store' && req.method === 'POST') {
    try {
      const body = await readJsonBody(req);
      writeStore(body.data);
      return sendJson(res, 200, { ok: true });
    } catch (e) {
      return sendJson(res, 400, { ok: false, error: e.message });
    }
  }

  if (url === '/api/run-sample' && req.method === 'POST') {
    if (!GPP_PATH) {
      return sendJson(res, 500, { error: 'Không tìm thấy trình biên dịch g++ trên máy.' });
    }
    const workDir = path.join(os.tmpdir(), `themis-run-${crypto.randomUUID()}`);
    fs.mkdirSync(workDir, { recursive: true });
    try {
      const { code, input = '', fileName = 'BAI', timeLimitMs = 1500 } = await readJsonBody(req);
      const comp = await compileCpp(code || '', workDir);
      if (!comp.ok) {
        return sendJson(res, 200, {
          status: 'CE',
          compileMs: comp.compileMs,
          stderr: comp.stderr,
          hints: comp.hints,
          output: '',
        });
      }
      const run = await runSingleTest(comp.exePath, workDir, 0, input, fileName, timeLimitMs);
      return sendJson(res, 200, {
        status: run.verdict === 'OK' ? 'OK' : run.verdict,
        compileMs: comp.compileMs,
        timeMs: run.timeMs,
        output: run.output,
        stderr: run.stderr,
        ioMode: run.ioMode,
      });
    } catch (e) {
      return sendJson(res, 500, { error: e.message });
    } finally {
      fs.rmSync(workDir, { recursive: true, force: true });
    }
  }

  if (url === '/api/judge' && req.method === 'POST') {
    if (!GPP_PATH) {
      return sendJson(res, 500, { error: 'Không tìm thấy trình biên dịch g++ trên máy.' });
    }
    const workDir = path.join(os.tmpdir(), `themis-judge-${crypto.randomUUID()}`);
    fs.mkdirSync(workDir, { recursive: true });
    try {
      const { code, fileName = 'BAI', timeLimitMs = 1000, tests = [] } = await readJsonBody(req);
      const maxScore = tests.reduce((s, t) => s + (Number(t.points) || 0), 0);
      const comp = await compileCpp(code || '', workDir);
      if (!comp.ok) {
        return sendJson(res, 200, {
          engine: 'Local Themis (MinGW g++ -O2 -std=c++17)',
          status: 'CE',
          compileMs: comp.compileMs,
          compilerOutput: comp.stderr,
          compilerHints: comp.hints,
          totalScore: 0,
          maxScore: Number(maxScore.toFixed(2)),
          passedCount: 0,
          totalCount: tests.length,
          results: tests.map((t, idx) => ({
            id: t.id || `Test ${String(idx + 1).padStart(2, '0')}`,
            subtask: t.subtask || 'Subtask 1',
            verdict: 'CE',
            timeMs: 0,
            score: 0,
            maxPoints: Number(t.points) || 0,
            message: 'Dịch bị lỗi',
          })),
        });
      }

      const results = [];
      let totalScore = 0;
      let passedCount = 0;

      for (let i = 0; i < tests.length; i++) {
        const t = tests[i];
        const run = await runSingleTest(comp.exePath, workDir, i + 1, t.input, fileName, timeLimitMs);
        let verdict = run.verdict;
        let score = 0;
        let message = '';

        if (run.verdict === 'OK') {
          const got = normalizeOutput(run.output);
          const exp = normalizeOutput(t.expected);
          if (got === exp) {
            verdict = 'AC';
            score = Number(t.points) || 0;
            totalScore += score;
            passedCount += 1;
            message = `Kết quả đúng (${run.ioMode})`;
          } else {
            verdict = 'WA';
            message = 'Kết quả sai';
          }
        } else if (run.verdict === 'TLE') {
          message = `Chạy quá thời gian (${(timeLimitMs / 1000).toFixed(2)}s)`;
        } else {
          message = run.stderr || 'Lỗi thực thi (RTE)';
        }

        results.push({
          id: t.id || `Test ${String(i + 1).padStart(2, '0')}`,
          subtask: t.subtask || 'Subtask 1',
          verdict,
          timeMs: run.timeMs,
          score: Number(score.toFixed(2)),
          maxPoints: Number(t.points) || 0,
          message,
          ioMode: run.ioMode,
          isSample: Boolean(t.isSample),
          inputPreview: t.isSample || t.showPreview ? String(t.input).slice(0, 220) : undefined,
          expectedPreview: t.isSample || t.showPreview ? String(t.expected).slice(0, 220) : undefined,
          actualPreview: t.isSample || t.showPreview ? String(run.output || '').slice(0, 220) : undefined,
        });
      }

      const overallStatus =
        passedCount === tests.length
          ? 'AC'
          : results.some((r) => r.verdict === 'TLE')
          ? 'TLE'
          : results.some((r) => r.verdict === 'RTE')
          ? 'RTE'
          : 'WA';

      return sendJson(res, 200, {
        engine: `Local Themis (${GPP_VERSION})`,
        status: overallStatus,
        compileMs: comp.compileMs,
        compilerOutput: comp.warnings || '',
        compilerHints: [],
        totalScore: Number(totalScore.toFixed(2)),
        maxScore: Number(maxScore.toFixed(2)),
        passedCount,
        totalCount: tests.length,
        results,
      });
    } catch (e) {
      return sendJson(res, 500, { error: e.message });
    } finally {
      fs.rmSync(workDir, { recursive: true, force: true });
    }
  }

  return serveStatic(req, res);
});

server.listen(PORT, '127.0.0.1', () => {
  console.log(`[Themis Judge] Server running at http://localhost:${PORT}`);
  console.log(`[Themis Judge] Compiler: ${GPP_PATH || 'NOT FOUND'}`);
});
