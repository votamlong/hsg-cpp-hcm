// Themis-style C++ Judge Client
// Automatically uses Local MinGW g++ Themis Server when running on PC,
// and seamlessly falls back to Wandbox GCC 13.2 (with POSIX fork multi-test Themis harness)
// when hosted statically on GitHub Pages!

const LOCAL_API_BASE = (() => {
  if (typeof window === 'undefined') return '';
  const { hostname, port } = window.location;
  if (hostname === 'localhost' || hostname === '127.0.0.1') {
    // Vite dev server proxies /api -> localhost:3001; direct :3001 serves /api directly.
    if (port === '5173' || port === '3001') return '';
    return 'http://localhost:3001';
  }
  return '';
})();

let cachedHealth = null;

export async function checkJudgeHealth(force = false) {
  if (cachedHealth && !force) return cachedHealth;
  if (typeof window !== 'undefined') {
    const isLocal =
      window.location.hostname === 'localhost' ||
      window.location.hostname === '127.0.0.1';
    if (isLocal) {
      try {
        const res = await fetch(`${LOCAL_API_BASE}/api/health`, {
          signal: AbortSignal.timeout(2000),
        });
        if (res.ok) {
          const data = await res.json();
          if (data && data.ok) {
            cachedHealth = {
              mode: 'local',
              label: 'Local Themis (g++ PC)',
              detail: data.gppVersion || data.compiler || 'MinGW g++',
              ready: true,
            };
            return cachedHealth;
          }
        }
      } catch {
        // fallback to cloud
      }
    }
  }
  cachedHealth = {
    mode: 'cloud',
    label: 'Cloud Themis (GCC 13 Online)',
    detail: 'Biên dịch C++17 trực tuyến qua Wandbox (hỗ trợ freopen .INP/.OUT)',
    ready: true,
  };
  return cachedHealth;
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

export function explainCompilerErrors(stderr) {
  const hints = [];
  const lower = (stderr || '').toLowerCase();
  if (lower.includes("expected ';'") || lower.includes("expected ',' or ';'")) {
    hints.push('Thiếu dấu chấm phẩy `;` ở cuối câu lệnh (kiểm tra dòng báo lỗi và dòng ngay phía trên).');
  }
  if (lower.includes('was not declared in this scope')) {
    hints.push('Biến hoặc hàm chưa được khai báo, gõ sai chính tả, hoặc thiếu `using namespace std;` / `#include <bits/stdc++.h>`.');
  }
  if (lower.includes("expected '}'")) {
    hints.push('Thiếu dấu ngoặc nhọn đóng `}` của hàm `main()` hoặc vòng lặp `for`/`while`.');
  }
  if (lower.includes('no match for operator>>') || lower.includes('no match for operator<<')) {
    hints.push('Sai chiều dấu `>>` / `<<`: dùng `cin >> x` để nhập và `cout << x` để xuất.');
  }
  if (lower.includes('redefinition of') || lower.includes('redeclaration of')) {
    hints.push('Khai báo trùng tên biến hoặc hàm trong cùng phạm vi.');
  }
  if (hints.length === 0 && stderr) {
    hints.push('Xem số dòng (ví dụ `prog.cc:15:9`) để kiểm tra cú pháp quanh vị trí lỗi.');
  }
  return hints;
}

function escapeCppString(str) {
  return String(str || '')
    .replace(/\\/g, '\\\\')
    .replace(/"/g, '\\"')
    .replace(/\r/g, '')
    .replace(/\n/g, '\\n')
    .replace(/\t/g, '\\t');
}

// Build a single-compile POSIX fork() Themis runner for Wandbox Cloud mode
// Runs ALL test cases in 1 compile call while supporting freopen(FILE.INP/OUT), ifstream/ofstream, and stdio!
function buildCloudHarness(fileName, tests, timeLimitMs) {
  const cleanName = (fileName || 'BAI').replace(/[^A-Za-z0-9_]/g, '').toUpperCase() || 'BAI';
  const tlSec = Math.max(1, Math.ceil((Number(timeLimitMs) || 1000) / 1000));

  const casesInit = tests
    .map(
      (t, idx) =>
        `  {"${escapeCppString(t.id || `Test ${String(idx + 1).padStart(2, '0')}`)}", "${escapeCppString(t.input)}"}`
    )
    .join(',\n');

  return `
#include <cstdio>
#include <cstdlib>
#include <cstring>
#include <string>
#include <vector>
#include <fstream>
#include <iostream>
#include <chrono>
#include <unistd.h>
#include <sys/wait.h>
#include <fcntl.h>
#include <signal.h>

extern int __student_main();

struct __ThemisCase {
    std::string id;
    std::string input;
};

static std::string __read_file(const std::string& p) {
    std::ifstream f(p, std::ios::binary);
    if (!f.good()) return "";
    return std::string((std::istreambuf_iterator<char>(f)), std::istreambuf_iterator<char>());
}

static std::string __b64(const std::string& in) {
    static const char* T = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
    std::string out;
    int val = 0, valb = -6;
    for (unsigned char c : in) {
        val = (val << 8) + c;
        valb += 8;
        while (valb >= 0) {
            out.push_back(T[(val >> valb) & 0x3F]);
            valb -= 6;
        }
    }
    if (valb > -6) out.push_back(T[((val << 8) >> (valb + 8)) & 0x3F]);
    while (out.size() % 4) out.push_back('=');
    return out;
}

int main() {
    std::vector<__ThemisCase> cases = {
${casesInit}
    };
    const std::string inpName = "${cleanName}.INP";
    const std::string outName = "${cleanName}.OUT";
    const std::string outLower = "${cleanName.toLowerCase()}.out";
    const int tlMs = ${Math.max(300, Number(timeLimitMs) || 1000)};

    for (size_t i = 0; i < cases.size(); ++i) {
        std::remove(inpName.c_str());
        std::remove(outName.c_str());
        std::remove(outLower.c_str());
        std::remove("__themis_stdout.txt");
        {
            std::ofstream fin(inpName, std::ios::binary);
            fin << cases[i].input;
        }
        auto t0 = std::chrono::steady_clock::now();
        pid_t pid = fork();
        if (pid == 0) {
            int fdIn = open(inpName.c_str(), O_RDONLY);
            int fdOut = open("__themis_stdout.txt", O_WRONLY | O_CREAT | O_TRUNC, 0644);
            if (fdIn >= 0) { dup2(fdIn, 0); close(fdIn); }
            if (fdOut >= 0) { dup2(fdOut, 1); close(fdOut); }
            alarm(${tlSec + 1});
            int rc = __student_main();
            fflush(stdout);
            _exit(rc);
        }
        int status = 0;
        bool tle = false;
        while (true) {
            pid_t r = waitpid(pid, &status, WNOHANG);
            auto elapsed = std::chrono::duration_cast<std::chrono::milliseconds>(
                std::chrono::steady_clock::now() - t0
            ).count();
            if (r == pid) break;
            if (elapsed > tlMs) {
                tle = true;
                kill(pid, SIGKILL);
                waitpid(pid, &status, 0);
                break;
            }
            usleep(5000);
        }
        long long elapsedMs = std::chrono::duration_cast<std::chrono::milliseconds>(
            std::chrono::steady_clock::now() - t0
        ).count();

        std::string verdict = "OK";
        std::string ioMode = "stdio";
        std::string outData;
        if (tle) {
            verdict = "TLE";
        } else if (!WIFEXITED(status) || WEXITSTATUS(status) != 0) {
            verdict = "RTE";
        } else {
            std::string fOut = __read_file(outName);
            std::string fLow = __read_file(outLower);
            std::string sOut = __read_file("__themis_stdout.txt");
            if (!fOut.empty()) { outData = fOut; ioMode = "file (" + outName + ")"; }
            else if (!fLow.empty()) { outData = fLow; ioMode = "file (" + outLower + ")"; }
            else { outData = sOut; ioMode = "stdio"; }
        }
        std::cout << "__THM__|" << i << "|" << verdict << "|" << elapsedMs << "|" << ioMode << "|" << __b64(outData) << "\\n";
    }
    return 0;
}
`;
}

function decodeBase64Utf8(b64) {
  try {
    const bin = atob(b64 || '');
    const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
    return new TextDecoder('utf-8').decode(bytes);
  } catch {
    return '';
  }
}

async function runWandboxBatch(studentCode, fileName, tests, timeLimitMs) {
  const runnerCode = buildCloudHarness(fileName, tests, timeLimitMs);
  // Compile student code with -Dmain=__student_main in a separate translation unit
  // Actually Wandbox compiles `code` as prog.cc; we put student in prog.cc and runner in __runner.cc
  // Wait: -Dmain=__student_main would rename main in BOTH files!
  // Instead, keep student code unmodified in `prog.cc` by putting a tiny wrapper or renaming only student's main cleanly:
  const safeStudent = studentCode.replace(/\bint\s+main\s*\(/, 'int __student_main(');
  if (safeStudent === studentCode) {
    return {
      ok: false,
      ce: true,
      stderr: 'Không tìm thấy hàm `int main()` trong mã nguồn C++ của em.',
    };
  }

  const combined = `${safeStudent}\n\n// --- THEMIS CLOUD HARNESS ---\n${runnerCode}`;
  const t0 = performance.now();
  const res = await fetch('https://wandbox.org/api/compile.json', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      compiler: 'gcc-13.2.0',
      code: combined,
      options: 'c++17',
      'compiler-option-raw': '-O2',
    }),
  });
  if (!res.ok) {
    throw new Error(`Máy chủ biên dịch trực tuyến phản hồi lỗi (${res.status}).`);
  }
  const data = await res.json();
  const elapsed = Math.round(performance.now() - t0);

  if (data.compiler_error || (data.status !== '0' && !data.program_output?.includes('__THM__|'))) {
    const errMsg = data.compiler_error || data.compiler_message || data.program_error || 'Lỗi biên dịch';
    return {
      ok: false,
      ce: true,
      compileMs: elapsed,
      stderr: errMsg,
    };
  }

  const parsed = {};
  const lines = String(data.program_output || '').split(/\r?\n/);
  for (const line of lines) {
    if (!line.startsWith('__THM__|')) continue;
    const parts = line.split('|');
    const idx = Number(parts[1]);
    parsed[idx] = {
      verdict: parts[2],
      timeMs: Number(parts[3]) || 0,
      ioMode: parts[4] || 'stdio',
      output: decodeBase64Utf8(parts[5] || ''),
    };
  }

  return {
    ok: true,
    compileMs: elapsed,
    parsed,
  };
}

export async function runSampleCode({ code, input, fileName = 'BAI', timeLimitMs = 1500 }) {
  const health = await checkJudgeHealth();
  if (health.mode === 'local') {
    const res = await fetch(`${LOCAL_API_BASE}/api/run-sample`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code, input, fileName, timeLimitMs }),
    });
    return await res.json();
  }

  // Cloud Wandbox single-test run
  try {
    const batch = await runWandboxBatch(
      code,
      fileName,
      [{ id: 'Sample', input: input || '' }],
      timeLimitMs
    );
    if (!batch.ok) {
      return {
        status: 'CE',
        compileMs: batch.compileMs || 0,
        stderr: batch.stderr,
        hints: explainCompilerErrors(batch.stderr),
        output: '',
      };
    }
    const r0 = batch.parsed[0] || { verdict: 'RTE', timeMs: 0, output: '', ioMode: 'unknown' };
    return {
      status: r0.verdict,
      compileMs: batch.compileMs,
      timeMs: r0.timeMs,
      output: r0.output,
      stderr: r0.verdict === 'TLE' ? 'Quá thời gian chạy' : r0.verdict === 'RTE' ? 'Lỗi thực thi (RTE)' : '',
      ioMode: r0.ioMode,
    };
  } catch (e) {
    return {
      status: 'ERR',
      stderr: `Không kết nối được máy chủ biên dịch trực tuyến (${e.message}). Nếu đang ở trên PC, hãy chạy CHAY_TREN_PC.bat để chấm Themis cục bộ siêu tốc!`,
      output: '',
    };
  }
}

export async function judgeThemis({ code, fileName = 'BAI', timeLimitMs = 1000, tests = [] }) {
  const health = await checkJudgeHealth();
  if (health.mode === 'local') {
    const res = await fetch(`${LOCAL_API_BASE}/api/judge`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code, fileName, timeLimitMs, tests }),
    });
    if (!res.ok) {
      throw new Error('Máy chấm Local Themis gặp lỗi.');
    }
    return await res.json();
  }

  // Cloud Wandbox batch Themis judge
  const maxScore = tests.reduce((s, t) => s + (Number(t.points) || 0), 0);
  const batch = await runWandboxBatch(code, fileName, tests, timeLimitMs);

  if (!batch.ok) {
    return {
      engine: 'Cloud Themis (GCC 13.2 Online)',
      status: 'CE',
      compileMs: batch.compileMs || 0,
      compilerOutput: batch.stderr,
      compilerHints: explainCompilerErrors(batch.stderr),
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
    };
  }

  const results = [];
  let totalScore = 0;
  let passedCount = 0;

  for (let i = 0; i < tests.length; i++) {
    const t = tests[i];
    const run = batch.parsed[i] || { verdict: 'RTE', timeMs: 0, output: '', ioMode: 'error' };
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
      message = 'Lỗi thực thi (RTE)';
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

  return {
    engine: 'Cloud Themis (GCC 13.2 Online)',
    status: overallStatus,
    compileMs: batch.compileMs,
    compilerOutput: '',
    compilerHints: [],
    totalScore: Number(totalScore.toFixed(2)),
    maxScore: Number(maxScore.toFixed(2)),
    passedCount,
    totalCount: tests.length,
    results,
  };
}
