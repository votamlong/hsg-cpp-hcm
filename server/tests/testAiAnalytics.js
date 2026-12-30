import assert from 'node:assert/strict';
import {
  buildFallbackTeamAnalysis,
  computeStudentAnalytics,
  mergeAllProblems,
} from '../../src/utils/studentAnalytics.js';
import { callGeminiStructured } from '../../worker/geminiAi.js';

const MOCK_BUILTIN = [
  { id: 'TONGCHIA', topic: 'Lý thuyết số & Sàng Eratosthenes', maxScore: 6, getTests: () => [] },
  { id: 'SNTDOAN', topic: 'Lý thuyết số & Sàng Eratosthenes', maxScore: 6, getTests: () => [] },
];

const custom = [
  {
    id: 'AI_TEST_1',
    title: 'Bài tập AI mẫu',
    topic: 'Quy hoạch động (DP)',
    difficulty: 'Nâng cao (Đội tuyển)',
    maxScore: 7,
    tests: [{ id: 'T1', subtask: 'Subtask 1', input: '1\n', expected: '1', points: 7, isSample: true }],
  },
];

const merged = mergeAllProblems(MOCK_BUILTIN, custom);
assert.equal(merged.length, MOCK_BUILTIN.length + 1);
assert.equal(merged[0].getTests().length, 1);

const users = {
  giaovien: { username: 'giaovien', role: 'teacher', fullName: 'GV' },
  hs1: {
    username: 'hs1',
    role: 'student',
    fullName: 'Nguyễn Văn A',
    grade: 'Lớp 9A1',
    school: 'THCS Bình Tân',
    progress: {
      completedLessons: { L1: {}, L2: {}, L3: {} },
      decoderProgress: { D1: { score: 4 }, D2: { score: 4 } },
      problemScores: {
        TONGCHIA: { bestScore: 6, maxScore: 6, verdict: 'AC' },
        AI_TEST_1: { bestScore: 7, maxScore: 7, verdict: 'AC' },
      },
      examResults: { EXAM1: { bestTotal: 15 } },
      studyDays: ['2026-12-16', '2026-12-17', '2026-12-18'],
      submissions: [
        { problemId: 'AI_TEST_1', verdict: 'AC', totalScore: 7, maxScore: 7 },
        { problemId: 'TONGCHIA', verdict: 'AC', totalScore: 6, maxScore: 6 },
        { problemId: 'TONGCHIA', verdict: 'WA', totalScore: 2, maxScore: 6 },
      ],
    },
  },
  hs2: {
    username: 'hs2',
    role: 'student',
    fullName: 'Trần Thị B',
    grade: 'Lớp 8A2',
    school: 'THCS Bình Tân',
    progress: {
      completedLessons: {},
      decoderProgress: {},
      problemScores: {},
      examResults: {},
      studyDays: ['2026-12-18'],
      submissions: [],
    },
  },
};

const list = computeStudentAnalytics(users, merged);
assert.equal(list.length, 2);
assert.equal(list[0].user.username, 'hs1');
assert.ok(list[0].selectionScore > list[1].selectionScore);
assert.ok(list[0].trendDelta > 0);
assert.equal(list[0].aiProblemsDone, 1);

const fb = buildFallbackTeamAnalysis(list, 1);
assert.equal(fb.officialTeam[0].username, 'hs1');
assert.ok(fb.recommendedProblemsToAssign.length >= 1);

console.log('HSG C++ Analytics & Fallback Team Selection test PASSED! Top candidate:', list[0].user.fullName, 'score=', list[0].selectionScore);

let seenHeaders = null;
const mockOkFetch = async (_url, opts = {}) => {
  seenHeaders = opts.headers || {};
  return new Response(JSON.stringify({ output_text: '{"ok":true}' }), {
    status: 200,
    headers: { 'Content-Type': 'application/json' },
  });
};
const okRes = await callGeminiStructured({
  apiKey: 'AIzaTestKey',
  model: 'gemini-4-hydrogen',
  input: 'hi',
  schema: { type: 'object', properties: { ok: { type: 'boolean' } } },
  fetchImpl: mockOkFetch,
});
assert.equal(okRes.data.ok, true);
assert.equal('Api-Revision' in seenHeaders, false, 'Must NOT send Api-Revision so browser CORS preflight succeeds');

const mockLocationErrFetch = async () =>
  new Response(JSON.stringify([{ error: { message: 'User location is not supported for the API use.' } }]), {
    status: 400,
    headers: { 'Content-Type': 'application/json' },
  });
await assert.rejects(
  () =>
    callGeminiStructured({
      apiKey: 'AIzaTestKey',
      model: 'gemini-4-hydrogen',
      input: 'hi',
      schema: { type: 'object' },
      fetchImpl: mockLocationErrFetch,
    }),
  /trình duyệt tại Việt Nam|Hồng Kông|User location is not supported/
);
console.log('HSG C++ Gemini CORS Header & Location Error handling test PASSED!');
