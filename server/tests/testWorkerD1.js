import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import worker from '../../worker/index.js';

function createD1Shim() {
  const sqlite = new DatabaseSync(':memory:');
  return {
    prepare(sql) {
      let bound = [];
      return {
        bind(...args) {
          bound = args;
          return this;
        },
        async run() {
          const info = sqlite.prepare(sql).run(...bound);
          return { success: true, meta: { last_row_id: Number(info.lastInsertRowid || 0) } };
        },
        async first() {
          return sqlite.prepare(sql).get(...bound) || null;
        },
        async all() {
          return { results: sqlite.prepare(sql).all(...bound) };
        },
      };
    },
  };
}

async function run() {
  const env = { DB: createD1Shim(), JWT_SECRET: 'hsg-d1-test' };

  const health = await (
    await worker.fetch(new Request('https://hsg-cpp-hcm.votamlong.workers.dev/api/health'), env)
  ).json();
  assert.equal(health.liveDb, true);
  assert.equal(health.mode, 'cloudflare-d1');

  const regRes = await worker.fetch(
    new Request('https://hsg-cpp-hcm.votamlong.workers.dev/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        username: 'baotram8a2',
        password: 'password123',
        fullName: 'Nguyễn Bảo Trâm',
        school: 'THCS Bình Tân',
        grade: 'Lớp 8A2',
      }),
    }),
    env
  );
  assert.equal(regRes.status, 201);
  const reg = await regRes.json();

  const progRes = await worker.fetch(
    new Request('https://hsg-cpp-hcm.votamlong.workers.dev/api/progress', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${reg.token}` },
      body: JSON.stringify({
        progress: { problemScores: { SNTDOAN: { bestScore: 6, maxScore: 6, verdict: 'AC', attempts: 1 } } },
      }),
    }),
    env
  );
  assert.equal(progRes.status, 200);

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
  assert.ok(teaLogin.students?.baotram8a2);

  const chgRes = await worker.fetch(
    new Request('https://hsg-cpp-hcm.votamlong.workers.dev/api/auth/change-password', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${reg.token}` },
      body: JSON.stringify({ currentPassword: 'password123', newPassword: 'tramNew2026' }),
    }),
    env
  );
  assert.equal(chgRes.status, 200);

  const resetRes = await worker.fetch(
    new Request('https://hsg-cpp-hcm.votamlong.workers.dev/api/teacher/students/baotram8a2/reset-password', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${teaLogin.token}` },
      body: JSON.stringify({ newPassword: 'resetTram99' }),
    }),
    env
  );
  assert.equal(resetRes.status, 200);

  const loginReset = await worker.fetch(
    new Request('https://hsg-cpp-hcm.votamlong.workers.dev/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: 'baotram8a2', password: 'resetTram99' }),
    }),
    env
  );
  assert.equal(loginReset.status, 200);

  // Multi-teacher create, reset-password, delete on D1
  const createTea = await worker.fetch(
    new Request('https://hsg-cpp-hcm.votamlong.workers.dev/api/teacher/teachers', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${teaLogin.token}` },
      body: JSON.stringify({
        username: 'gv_linh',
        password: 'gvLinh2026',
        fullName: 'Cô Đỗ Mỹ Linh',
        school: 'THCS Bình Tân',
        grade: 'Tổ Tin học',
      }),
    }),
    env
  );
  assert.equal(createTea.status, 201);

  const resetTea = await worker.fetch(
    new Request('https://hsg-cpp-hcm.votamlong.workers.dev/api/teacher/teachers/gv_linh/reset-password', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${teaLogin.token}` },
      body: JSON.stringify({ newPassword: 'gvLinhReset' }),
    }),
    env
  );
  assert.equal(resetTea.status, 200);

  const delTea = await worker.fetch(
    new Request('https://hsg-cpp-hcm.votamlong.workers.dev/api/teacher/teachers/gv_linh', {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${teaLogin.token}` },
    }),
    env
  );
  assert.equal(delTea.status, 200);

  // D1 custom problem publish + get
  const pubRes = await worker.fetch(
    new Request('https://hsg-cpp-hcm.votamlong.workers.dev/api/teacher/problems', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${teaLogin.token}` },
      body: JSON.stringify({
        problem: {
          id: 'D1TESTAI',
          title: 'Bài D1 AI Test',
          topic: 'Số học',
          difficulty: 'Cơ bản',
          maxScore: 6,
          timeLimitMs: 1000,
          statement: 'In ra tổng 2 số.',
          inputFormat: 'a, b',
          outputFormat: 'a + b',
          tests: [{ id: 'Test 01', subtask: 'Subtask 1', input: '2 3\n', expected: '5', points: 6, isSample: true }],
        },
      }),
    }),
    env
  );
  assert.equal(pubRes.status, 201);
  const probList = await (await worker.fetch(new Request('https://hsg-cpp-hcm.votamlong.workers.dev/api/problems'), env)).json();
  assert.ok(probList.problems.some((p) => p.id === 'D1TESTAI'));

  console.log('HSG C++ Cloudflare Worker + D1 test PASSED:', teaLogin.students.baotram8a2.fullName);
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
