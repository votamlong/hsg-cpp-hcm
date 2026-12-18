const encoder = new TextEncoder();
const decoder = new TextDecoder();

export function todayStr() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function createEmptyProgress() {
  return {
    completedLessons: {},
    lessonNotes: {},
    decoderProgress: {},
    problemScores: {},
    submissions: [],
    examResults: {},
    studyDays: [todayStr()],
    codeDrafts: {},
  };
}

export function utf8ToBase64(str) {
  const bytes = encoder.encode(str);
  let bin = '';
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    bin += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return btoa(bin);
}

export function base64ToUtf8(b64) {
  const clean = String(b64 || '').replace(/\s+/g, '');
  const bin = atob(clean);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return decoder.decode(bytes);
}

function ghHeaders(token) {
  return {
    Authorization: `Bearer ${token}`,
    Accept: 'application/vnd.github+json',
    'Content-Type': 'application/json',
    'User-Agent': 'HSG-CPP-HCM-Worker',
    'X-GitHub-Api-Version': '2022-11-28',
  };
}

export function sanitizeUser(u) {
  if (!u) return null;
  const { passwordHash: _ph, password: _p, ...rest } = u;
  return {
    ...rest,
    progress: { ...createEmptyProgress(), ...(rest.progress || {}) },
  };
}

export function buildStudentsMap(usersMap) {
  const out = {};
  for (const [k, u] of Object.entries(usersMap || {})) {
    if (u && u.role !== 'teacher') {
      out[k] = sanitizeUser(u);
    }
  }
  return out;
}

export function buildTeachersList(usersMap) {
  return Object.values(usersMap || {})
    .filter((u) => u && u.role === 'teacher')
    .map((u) => sanitizeUser(u));
}

export async function createInitialDb(hashPasswordFn) {
  const gvHash = await hashPasswordFn('hsg2026');
  const stuHash = await hashPasswordFn('123456');
  const today = todayStr();
  const nowIso = new Date().toISOString();

  return {
    version: 1,
    customProblems: [],
    users: {
      giaovien: {
        username: 'giaovien',
        passwordHash: gvHash,
        fullName: 'Giáo viên Đội tuyển Tin học',
        role: 'teacher',
        school: 'THCS TP.HCM',
        grade: 'GV phụ trách',
        createdAt: nowIso,
        progress: createEmptyProgress(),
      },
      minhanh: {
        username: 'minhanh',
        passwordHash: stuHash,
        fullName: 'Nguyễn Minh Anh (Mẫu)',
        role: 'student',
        school: 'THCS Bình Tân',
        grade: 'Lớp 9A1',
        target: 'Giải Ba TP.HCM',
        createdAt: nowIso,
        progress: {
          completedLessons: {
            L1: { completedAt: nowIso, quizScore: 3 },
            L2: { completedAt: nowIso, quizScore: 3 },
            L3: { completedAt: nowIso, quizScore: 2 },
            L5: { completedAt: nowIso, quizScore: 3 },
          },
          lessonNotes: {},
          decoderProgress: {
            D1: { score: 4, maxScore: 4, attempts: 1, completedAt: nowIso },
            D2: { score: 4, maxScore: 4, attempts: 1, completedAt: nowIso },
            D3: { score: 3, maxScore: 4, attempts: 2, completedAt: nowIso },
            D5: { score: 4, maxScore: 4, attempts: 1, completedAt: nowIso },
          },
          problemScores: {
            TONGCHIA: { bestScore: 6, maxScore: 6, verdict: 'AC', attempts: 2, lastSubmittedAt: nowIso },
            SNTDOAN: { bestScore: 6, maxScore: 6, verdict: 'AC', attempts: 3, lastSubmittedAt: nowIso },
            TONGDOAN: { bestScore: 7, maxScore: 7, verdict: 'AC', attempts: 1, lastSubmittedAt: nowIso },
            CATGO: { bestScore: 4.2, maxScore: 7, verdict: 'TLE', attempts: 2, lastSubmittedAt: nowIso },
          },
          submissions: [
            {
              id: 'sub-demo-1',
              problemId: 'TONGDOAN',
              problemTitle: 'Truy vấn tổng đoạn [L, R]',
              verdict: 'AC',
              totalScore: 7,
              maxScore: 7,
              passedCount: 8,
              totalCount: 8,
              engine: 'Local Themis',
              submittedAt: nowIso,
            },
            {
              id: 'sub-demo-2',
              problemId: 'CATGO',
              problemTitle: 'Cắt gỗ lấy đủ M mét',
              verdict: 'TLE',
              totalScore: 4.2,
              maxScore: 7,
              passedCount: 5,
              totalCount: 8,
              engine: 'Local Themis',
              submittedAt: nowIso,
            },
          ],
          examResults: {
            EXAM1: {
              bestTotal: 13.5,
              maxTotal: 20,
              breakdown: { TONGCHIA: 6, TONGDOAN: 7, XEPPHONG: 0.5 },
              submittedAt: nowIso,
            },
          },
          studyDays: [today],
          codeDrafts: {},
        },
      },
      quocbao: {
        username: 'quocbao',
        passwordHash: stuHash,
        fullName: 'Trần Quốc Bảo (Mẫu)',
        role: 'student',
        school: 'THCS Bình Tân',
        grade: 'Lớp 8A3',
        target: 'Giải Ba TP.HCM',
        createdAt: nowIso,
        progress: {
          completedLessons: {
            L1: { completedAt: nowIso, quizScore: 3 },
          },
          lessonNotes: {},
          decoderProgress: {
            D1: { score: 3, maxScore: 4, attempts: 1, completedAt: nowIso },
          },
          problemScores: {
            TONGCHIA: { bestScore: 3.6, maxScore: 6, verdict: 'TLE', attempts: 2, lastSubmittedAt: nowIso },
          },
          submissions: [
            {
              id: 'sub-demo-3',
              problemId: 'TONGCHIA',
              problemTitle: 'Tổng các số chia hết cho K',
              verdict: 'TLE',
              totalScore: 3.6,
              maxScore: 6,
              passedCount: 5,
              totalCount: 8,
              engine: 'Local Themis',
              submittedAt: nowIso,
            },
          ],
          examResults: {},
          studyDays: [today],
          codeDrafts: {},
        },
      },
    },
  };
}

export function createGithubDbClient(env, hashPasswordFn, fetchImpl = fetch) {
  const token = env.GITHUB_TOKEN;
  const repoFull = env.GITHUB_DB_REPO || 'votamlong/hsg-cpp-db';
  const filePath = env.GITHUB_DB_PATH || 'data/hsg-cpp-db.json';
  const branch = env.GITHUB_DB_BRANCH || 'main';
  const apiUrl = `https://api.github.com/repos/${repoFull}/contents/${filePath}`;

  async function readDb() {
    const res = await fetchImpl(`${apiUrl}?ref=${encodeURIComponent(branch)}&_t=${Date.now()}`, {
      headers: { ...ghHeaders(token), 'Cache-Control': 'no-cache' },
    });
    if (res.status === 404) {
      const init = await createInitialDb(hashPasswordFn);
      const putRes = await writeDb(init, null, 'Initialize HSG C++ HCM GitHub DB');
      return { db: init, sha: putRes.sha };
    }
    if (!res.ok) {
      const errTxt = await res.text();
      throw new Error(`GitHub DB Read Error (${res.status}): ${errTxt}`);
    }
    const payload = await res.json();
    const db = JSON.parse(base64ToUtf8(payload.content));
    return { db, sha: payload.sha };
  }

  async function writeDb(db, sha, message = 'Update HSG C++ HCM DB') {
    const body = {
      message,
      content: utf8ToBase64(JSON.stringify(db, null, 2)),
      branch,
    };
    if (sha) body.sha = sha;
    const res = await fetchImpl(apiUrl, {
      method: 'PUT',
      headers: ghHeaders(token),
      body: JSON.stringify(body),
    });
    if (!res.ok) {
      const err = new Error(`GitHub DB Write Error (${res.status})`);
      err.status = res.status;
      throw err;
    }
    const out = await res.json();
    return { sha: out.content?.sha || null };
  }

  async function mutateDb(mutatorFn, message) {
    let lastErr = null;
    for (let attempt = 0; attempt < 4; attempt++) {
      const { db, sha } = await readDb();
      const result = await mutatorFn(db);
      try {
        await writeDb(db, sha, message);
        return { db, result };
      } catch (err) {
        lastErr = err;
        if (err.status === 409 || err.status === 422) {
          continue;
        }
        throw err;
      }
    }
    throw lastErr || new Error('GitHub DB conflict after retries');
  }

  return {
    repoFull,
    readDb,
    mutateDb,
    sanitizeUser,
    buildStudentsMap,
    buildTeachersList,
    createEmptyProgress,
    todayStr,
  };
}
