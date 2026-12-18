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

    console.log('HSG C++ GitHub Repo JSON Live DB test PASSED:', teaLogin.students.hoangnam9a1.fullName);
  } finally {
    globalThis.fetch = origFetch;
  }
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
