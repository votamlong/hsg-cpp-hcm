import assert from 'node:assert/strict';
import worker from '../../worker/index.js';

function createMockGithubFetch() {
  const files = new Map();
  let shaSeq = 1;

  return async (url, opts = {}) => {
    const u = new URL(url);
    const key = u.pathname;
    const method = (opts.method || 'GET').toUpperCase();

    if (method === 'GET') {
      if (!files.has(key)) {
        return new Response(JSON.stringify({ message: 'Not Found' }), { status: 404 });
      }
      const rec = files.get(key);
      return new Response(JSON.stringify({ content: rec.content, sha: rec.sha }), { status: 200 });
    }

    if (method === 'PUT') {
      const body = JSON.parse(opts.body);
      const cur = files.get(key);
      if (cur && body.sha && body.sha !== cur.sha) {
        return new Response(JSON.stringify({ message: 'SHA conflict' }), { status: 409 });
      }
      const nextSha = `sha-${shaSeq++}`;
      files.set(key, { content: body.content, sha: nextSha });
      return new Response(JSON.stringify({ content: { sha: nextSha } }), { status: 201 });
    }

    return new Response('Method not allowed', { status: 405 });
  };
}

async function run() {
  const mockFetch = createMockGithubFetch();
  const env = {
    GITHUB_TOKEN: 'ghp_test_token',
    GITHUB_DB_REPO: 'votamlong/hsg-cpp-db',
    JWT_SECRET: 'hsg-test-secret',
  };

  const origFetch = globalThis.fetch;
  globalThis.fetch = async (url, opts) => {
    if (String(url).startsWith('https://api.github.com/')) {
      return mockFetch(url, opts);
    }
    if (String(url).startsWith('https://generativelanguage.googleapis.com/')) {
      const body = JSON.parse(opts.body || '{}');
      assert.equal(body.model, 'gemini-4-hydrogen');
      assert.equal(body.response_format?.mime_type, 'application/json');
      const isAnalyze = String(body.input || '').includes('officialTeam');
      const mockJson = isAnalyze
        ? {
            summaryOverview: 'Đội tuyển có 2 ứng viên sáng giá.',
            officialTeam: [{ username: 'hoangnam9a1', fullName: 'Lê Hoàng Nam', reason: 'AC nhanh', strengths: 'Số học', focusAreas: 'DP' }],
            reserveTeam: [{ username: 'quocbao', fullName: 'Trần Quốc Bảo (Mẫu)', reason: 'Có tiềm năng', potential: 'Cần thêm AC' }],
            mostImproved: [{ username: 'hoangnam9a1', fullName: 'Lê Hoàng Nam', progressNote: 'Tiến bộ đều' }],
            needSupport: [],
            recommendedProblemsToAssign: [{ topic: 'Quy hoạch động (DP)', difficulty: 'Khá (Giải Ba)', why: 'Bổ sung kiến thức' }],
          }
        : {
            id: 'TONGCHANAI',
            title: 'Tổng số chẵn trong mảng (AI)',
            topic: 'Mảng cộng dồn & Mảng hiệu',
            difficulty: 'Khá (Giải Ba)',
            maxScore: 6,
            timeLimitMs: 1000,
            statement: 'Tính tổng các phần tử chẵn.',
            inputFormat: 'N và mảng N số.',
            outputFormat: 'Một số nguyên.',
            subtasks: ['Subtask 1: N <= 100'],
            samples: [{ input: '3\n1 2 4', output: '6', note: '2 + 4 = 6' }],
            diagnosis: { dataType: 'long long', dataStructure: 'Mảng', algorithm: 'Duyệt O(N)', clue: 'Kiểm tra % 2 == 0' },
            hints: ['Duyệt qua từng phần tử', 'Dùng long long', 'Cộng khi a[i] % 2 == 0'],
            solutionCode: '#include <bits/stdc++.h>\nusing namespace std;\nint main(){return 0;}',
            tests: [
              { id: 'Test 01', subtask: 'Subtask 1', input: '3\n1 2 4\n', expected: '6', points: 3, isSample: true },
              { id: 'Test 02', subtask: 'Subtask 2', input: '2\n1 3\n', expected: '0', points: 3, isSample: false },
            ],
          };
      return new Response(
        JSON.stringify({
          id: 'int_mock_1',
          status: 'completed',
          steps: [{ type: 'model_output', content: [{ type: 'text', text: JSON.stringify(mockJson) }] }],
        }),
        { status: 200 }
      );
    }
    return origFetch(url, opts);
  };

  try {
    const health = await (
      await worker.fetch(new Request('https://hsg-cpp-hcm.votamlong.workers.dev/api/health'), env)
    ).json();
    assert.equal(health.liveDb, true);
    assert.equal(health.mode, 'github-db');
    assert.equal(health.repo, 'votamlong/hsg-cpp-db');

    // Register student
    const regRes = await worker.fetch(
      new Request('https://hsg-cpp-hcm.votamlong.workers.dev/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username: 'hoangnam9a1',
          password: 'password123',
          fullName: 'Lê Hoàng Nam',
          school: 'THCS Bình Tân',
          grade: 'Lớp 9A1',
          role: 'student',
        }),
      }),
      env
    );
    assert.equal(regRes.status, 201);
    const reg = await regRes.json();
    assert.ok(reg.token);

    // Save progress (lesson + Themis AC)
    const progRes = await worker.fetch(
      new Request('https://hsg-cpp-hcm.votamlong.workers.dev/api/progress', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${reg.token}` },
        body: JSON.stringify({
          progress: {
            completedLessons: { L1: { completedAt: new Date().toISOString(), quizScore: 3 } },
            problemScores: { TONGCHIA: { bestScore: 6, maxScore: 6, verdict: 'AC', attempts: 1 } },
            studyDays: ['2026-12-18'],
          },
        }),
      }),
      env
    );
    assert.equal(progRes.status, 200);

    // Teacher logs in and sees student + progress
    const teaLogin = await (
      await worker.fetch(
        new Request('https://hsg-cpp-hcm.votamlong.workers.dev/api/auth/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ username: 'giaovien', password: 'hsg2026' }),
        }),
        env
      )
    ).json();
    assert.ok(teaLogin.token);
    assert.ok(teaLogin.students?.hoangnam9a1, 'Giáo viên phải thấy học sinh mới đăng ký');
    assert.equal(teaLogin.students.hoangnam9a1.progress.problemScores.TONGCHIA.verdict, 'AC');

    // Student changes password -> old fails -> new succeeds
    const stuChg = await worker.fetch(
      new Request('https://hsg-cpp-hcm.votamlong.workers.dev/api/auth/change-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${reg.token}` },
        body: JSON.stringify({ currentPassword: 'password123', newPassword: 'namNew2026' }),
      }),
      env
    );
    assert.equal(stuChg.status, 200);

    const oldFail = await worker.fetch(
      new Request('https://hsg-cpp-hcm.votamlong.workers.dev/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: 'hoangnam9a1', password: 'password123' }),
      }),
      env
    );
    assert.equal(oldFail.status, 401);

    const newOk = await worker.fetch(
      new Request('https://hsg-cpp-hcm.votamlong.workers.dev/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: 'hoangnam9a1', password: 'namNew2026' }),
      }),
      env
    );
    assert.equal(newOk.status, 200);

    // Teacher changes own password
    const teaChg = await worker.fetch(
      new Request('https://hsg-cpp-hcm.votamlong.workers.dev/api/auth/change-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${teaLogin.token}` },
        body: JSON.stringify({ currentPassword: 'hsg2026', newPassword: 'gvCplusplus26' }),
      }),
      env
    );
    assert.equal(teaChg.status, 200);

    // Teacher resets student password
    const resetRes = await worker.fetch(
      new Request('https://hsg-cpp-hcm.votamlong.workers.dev/api/teacher/students/hoangnam9a1/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${teaLogin.token}` },
        body: JSON.stringify({ newPassword: 'resetByGv99' }),
      }),
      env
    );
    assert.equal(resetRes.status, 200);

    const stuAfterReset = await worker.fetch(
      new Request('https://hsg-cpp-hcm.votamlong.workers.dev/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: 'hoangnam9a1', password: 'resetByGv99' }),
      }),
      env
    );
    assert.equal(stuAfterReset.status, 200);

    // Multi-teacher create, login, list, reset-password, delete
    const createTea = await worker.fetch(
      new Request('https://hsg-cpp-hcm.votamlong.workers.dev/api/teacher/teachers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${teaLogin.token}` },
        body: JSON.stringify({
          username: 'gv_thuan',
          password: 'gvThuan2026',
          fullName: 'Thầy Phạm Minh Thuận',
          school: 'THCS Bình Tân',
          grade: 'Tổ Tin học',
        }),
      }),
      env
    );
    assert.equal(createTea.status, 201);

    const loginTea2 = await (
      await worker.fetch(
        new Request('https://hsg-cpp-hcm.votamlong.workers.dev/api/auth/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ username: 'gv_thuan', password: 'gvThuan2026' }),
        }),
        env
      )
    ).json();
    assert.equal(loginTea2.user.role, 'teacher');

    const teaList = await (
      await worker.fetch(
        new Request('https://hsg-cpp-hcm.votamlong.workers.dev/api/teacher/teachers', {
          headers: { Authorization: `Bearer ${loginTea2.token}` },
        }),
        env
      )
    ).json();
    assert.ok(teaList.teachers.some((t) => t.username === 'gv_thuan'));

    const delTea = await worker.fetch(
      new Request('https://hsg-cpp-hcm.votamlong.workers.dev/api/teacher/teachers/gv_thuan', {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${teaLogin.token}` },
      }),
      env
    );
    assert.equal(delTea.status, 200);

    // AI Gemini generate problem + publish + list + analyze students
    const genRes = await worker.fetch(
      new Request('https://hsg-cpp-hcm.votamlong.workers.dev/api/teacher/ai/generate-problem', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${teaLogin.token}` },
        body: JSON.stringify({ apiKey: 'AIzaTestFakeKey', model: 'gemini-4-hydrogen', topic: 'Mảng cộng dồn & Mảng hiệu' }),
      }),
      env
    );
    assert.equal(genRes.status, 200);
    const genData = await genRes.json();
    assert.equal(genData.problem.id, 'TONGCHANAI');

    const pubRes = await worker.fetch(
      new Request('https://hsg-cpp-hcm.votamlong.workers.dev/api/teacher/problems', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${teaLogin.token}` },
        body: JSON.stringify({ problem: genData.problem }),
      }),
      env
    );
    assert.equal(pubRes.status, 201);

    const listProbRes = await (
      await worker.fetch(new Request('https://hsg-cpp-hcm.votamlong.workers.dev/api/problems'), env)
    ).json();
    assert.ok(listProbRes.problems.some((p) => p.id === 'TONGCHANAI'));

    const anaRes = await worker.fetch(
      new Request('https://hsg-cpp-hcm.votamlong.workers.dev/api/teacher/ai/analyze-students', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${teaLogin.token}` },
        body: JSON.stringify({ apiKey: 'AIzaTestFakeKey', studentSummaries: [{ username: 'hoangnam9a1', fullName: 'Lê Hoàng Nam' }], quotaCount: 3 }),
      }),
      env
    );
    assert.equal(anaRes.status, 200);
    const anaData = await anaRes.json();
    assert.equal(anaData.analysis.officialTeam[0].username, 'hoangnam9a1');

    console.log('HSG C++ GitHub Repo JSON Live DB test PASSED:', teaLogin.students.hoangnam9a1.fullName);
  } finally {
    globalThis.fetch = origFetch;
  }
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
