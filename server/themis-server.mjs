import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { execFile, spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import crypto from 'node:crypto';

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
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
  });
  res.end(body);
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
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
    });
    res.end();
    return;
  }

  const url = (req.url || '').split('?')[0];

  if (url === '/api/health' && req.method === 'GET') {
    return sendJson(res, 200, {
      ok: Boolean(GPP_PATH),
      mode: 'local-themis',
      compiler: GPP_PATH,
      gppVersion: GPP_VERSION,
      platform: process.platform,
    });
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
