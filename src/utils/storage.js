// Student & Teacher Accounts + Learning Progress Store
// Persists in localStorage (works on GitHub Pages) AND auto-syncs to Local PC Server when available.

const STORAGE_KEY = 'hsg_cpp_hcm_store_v1';
const SESSION_KEY = 'hsg_cpp_hcm_session_v1';

function todayStr() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function createEmptyProgress() {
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

function createDefaultStore() {
  const today = todayStr();
  return {
    version: 1,
    users: {
      giaovien: {
        username: 'giaovien',
        password: 'hsg2026',
        fullName: 'Giáo viên Đội tuyển Tin học',
        role: 'teacher',
        school: 'THCS TP.HCM',
        grade: 'GV phụ trách',
        createdAt: new Date().toISOString(),
        progress: createEmptyProgress(),
      },
      minhanh: {
        username: 'minhanh',
        password: '123456',
        fullName: 'Nguyễn Minh Anh (Mẫu)',
        role: 'student',
        school: 'THCS Bình Tân',
        grade: 'Lớp 9A1',
        target: 'Giải Ba TP.HCM',
        createdAt: new Date().toISOString(),
        progress: {
          completedLessons: {
            L1: { completedAt: new Date().toISOString(), quizScore: 3 },
            L2: { completedAt: new Date().toISOString(), quizScore: 3 },
            L3: { completedAt: new Date().toISOString(), quizScore: 2 },
            L5: { completedAt: new Date().toISOString(), quizScore: 3 },
          },
          decoderProgress: {
            D1: { score: 4, maxScore: 4, attempts: 1, completedAt: new Date().toISOString() },
            D2: { score: 4, maxScore: 4, attempts: 1, completedAt: new Date().toISOString() },
            D3: { score: 3, maxScore: 4, attempts: 2, completedAt: new Date().toISOString() },
            D5: { score: 4, maxScore: 4, attempts: 1, completedAt: new Date().toISOString() },
          },
          problemScores: {
            TONGCHIA: { bestScore: 6, maxScore: 6, verdict: 'AC', attempts: 2, lastSubmittedAt: new Date().toISOString() },
            SNTDOAN: { bestScore: 6, maxScore: 6, verdict: 'AC', attempts: 3, lastSubmittedAt: new Date().toISOString() },
            TONGDOAN: { bestScore: 7, maxScore: 7, verdict: 'AC', attempts: 1, lastSubmittedAt: new Date().toISOString() },
            CATGO: { bestScore: 4.2, maxScore: 7, verdict: 'TLE', attempts: 2, lastSubmittedAt: new Date().toISOString() },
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
              submittedAt: new Date().toISOString(),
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
              submittedAt: new Date().toISOString(),
            },
          ],
          examResults: {
            EXAM1: {
              bestTotal: 13.5,
              maxTotal: 20,
              breakdown: { TONGCHIA: 6, TONGDOAN: 7, XEPPHONG: 0.5 },
              submittedAt: new Date().toISOString(),
            },
          },
          studyDays: [today],
          codeDrafts: {},
        },
      },
      quocbao: {
        username: 'quocbao',
        password: '123456',
        fullName: 'Trần Quốc Bảo (Mẫu)',
        role: 'student',
        school: 'THCS Bình Tân',
        grade: 'Lớp 8A3',
        target: 'Giải Ba TP.HCM',
        createdAt: new Date().toISOString(),
        progress: {
          completedLessons: {
            L1: { completedAt: new Date().toISOString(), quizScore: 3 },
          },
          decoderProgress: {
            D1: { score: 3, maxScore: 4, attempts: 1, completedAt: new Date().toISOString() },
          },
          problemScores: {
            TONGCHIA: { bestScore: 3.6, maxScore: 6, verdict: 'TLE', attempts: 2, lastSubmittedAt: new Date().toISOString() },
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
              submittedAt: new Date().toISOString(),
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

export function loadStore() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const def = createDefaultStore();
      localStorage.setItem(STORAGE_KEY, JSON.stringify(def));
      return def;
    }
    const parsed = JSON.parse(raw);
    if (!parsed || !parsed.users) {
      const def = createDefaultStore();
      localStorage.setItem(STORAGE_KEY, JSON.stringify(def));
      return def;
    }
    return parsed;
  } catch {
    return createDefaultStore();
  }
}

export function saveStore(store) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
  } catch {
    // quota fallback
  }
  // Fire-and-forget sync to Local PC Server if running locally
  if (
    typeof window !== 'undefined' &&
    (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1')
  ) {
    fetch('/api/store', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ data: store }),
    }).catch(() => {});
  }
}

export async function syncStoreFromLocalServer() {
  if (
    typeof window === 'undefined' ||
    (window.location.hostname !== 'localhost' && window.location.hostname !== '127.0.0.1')
  ) {
    return loadStore();
  }
  try {
    const res = await fetch('/api/store', { signal: AbortSignal.timeout(1500) });
    if (res.ok) {
      const { data } = await res.json();
      if (data && data.users) {
        const local = loadStore();
        // Merge users (prefer newer/richer records)
        const merged = {
          ...local,
          users: { ...local.users, ...data.users },
        };
        localStorage.setItem(STORAGE_KEY, JSON.stringify(merged));
        return merged;
      }
    }
  } catch {
    // ignore
  }
  return loadStore();
}

export function getSavedSessionUsername() {
  try {
    return localStorage.getItem(SESSION_KEY) || '';
  } catch {
    return '';
  }
}

export function setSavedSessionUsername(username) {
  try {
    if (username) localStorage.setItem(SESSION_KEY, username);
    else localStorage.removeItem(SESSION_KEY);
  } catch {
    // ignore
  }
}

export function registerAccount(store, { username, password, fullName, school, grade, role = 'student' }) {
  const cleanUser = String(username || '').trim().toLowerCase().replace(/[^a-z0-9_.-]/g, '');
  if (cleanUser.length < 3) {
    return { ok: false, error: 'Tên đăng nhập cần ít nhất 3 ký tự (chữ không dấu, số hoặc dấu gạch dưới).' };
  }
  if (!password || password.length < 4) {
    return { ok: false, error: 'Mật khẩu cần ít nhất 4 ký tự.' };
  }
  if (!fullName || fullName.trim().length < 2) {
    return { ok: false, error: 'Vui lòng nhập họ và tên học sinh.' };
  }
  if (store.users[cleanUser]) {
    return { ok: false, error: 'Tên đăng nhập này đã tồn tại. Hãy chọn tên khác hoặc đăng nhập.' };
  }

  const newUser = {
    username: cleanUser,
    password,
    fullName: fullName.trim(),
    role,
    school: (school || 'THCS TP.HCM').trim(),
    grade: (grade || 'Lớp 9').trim(),
    target: 'Giải Ba TP.HCM',
    createdAt: new Date().toISOString(),
    progress: createEmptyProgress(),
  };

  const nextStore = {
    ...store,
    users: {
      ...store.users,
      [cleanUser]: newUser,
    },
  };
  saveStore(nextStore);
  return { ok: true, store: nextStore, user: newUser };
}

export function loginAccount(store, { username, password }) {
  const cleanUser = String(username || '').trim().toLowerCase();
  const user = store.users[cleanUser];
  if (!user || user.password !== password) {
    return { ok: false, error: 'Sai tên đăng nhập hoặc mật khẩu.' };
  }
  // Ensure today is logged in studyDays
  const today = todayStr();
  const days = Array.isArray(user.progress?.studyDays) ? user.progress.studyDays : [];
  if (!days.includes(today)) {
    const updatedUser = {
      ...user,
      progress: {
        ...createEmptyProgress(),
        ...user.progress,
        studyDays: [...days, today],
      },
    };
    const nextStore = {
      ...store,
      users: { ...store.users, [cleanUser]: updatedUser },
    };
    saveStore(nextStore);
    return { ok: true, store: nextStore, user: updatedUser };
  }
  return { ok: true, store, user };
}

export function updateUserProgress(store, username, updaterFn) {
  const user = store.users[username];
  if (!user) return store;
  const currentProgress = { ...createEmptyProgress(), ...(user.progress || {}) };
  const nextProgress = updaterFn(currentProgress);
  const today = todayStr();
  const studyDays = Array.isArray(nextProgress.studyDays) ? nextProgress.studyDays : [];
  if (!studyDays.includes(today)) {
    nextProgress.studyDays = [...studyDays, today];
  }
  const nextStore = {
    ...store,
    users: {
      ...store.users,
      [username]: {
        ...user,
        progress: nextProgress,
      },
    },
  };
  saveStore(nextStore);
  return nextStore;
}

export function exportStudentReport(user) {
  const payload = {
    format: 'HSG_CPP_HCM_STUDENT_REPORT_V1',
    exportedAt: new Date().toISOString(),
    student: {
      username: user.username,
      fullName: user.fullName,
      school: user.school,
      grade: user.grade,
      role: 'student',
      target: user.target || 'Giải Ba TP.HCM',
      createdAt: user.createdAt,
      progress: user.progress,
    },
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `baocao-hsg-${user.username}-${todayStr()}.json`;
  a.click();
  URL.revokeObjectURL(url);
}

export function importStudentReports(store, reportObjects) {
  const nextUsers = { ...store.users };
  let importedCount = 0;
  for (const obj of reportObjects) {
    if (obj?.format === 'HSG_CPP_HCM_STUDENT_REPORT_V1' && obj.student?.username) {
      const u = obj.student.username;
      const existing = nextUsers[u];
      nextUsers[u] = {
        ...(existing || {}),
        ...obj.student,
        password: existing?.password || '123456',
      };
      importedCount += 1;
    }
  }
  const nextStore = { ...store, users: nextUsers };
  saveStore(nextStore);
  return { store: nextStore, importedCount };
}

export function changeAccountPassword(store, username, { currentPassword, newPassword }) {
  if (!username) return { ok: false, error: 'Vui lòng đăng nhập.' };
  if (!currentPassword || !newPassword) {
    return { ok: false, error: 'Vui lòng nhập đầy đủ mật khẩu hiện tại và mật khẩu mới.' };
  }
  if (String(newPassword).length < 4) {
    return { ok: false, error: 'Mật khẩu mới phải có ít nhất 4 ký tự.' };
  }
  const user = store.users?.[username];
  if (!user) return { ok: false, error: 'Không tìm thấy tài khoản.' };
  if (user.password !== String(currentPassword)) {
    return { ok: false, error: 'Mật khẩu hiện tại không đúng.' };
  }
  const nextStore = {
    ...store,
    users: {
      ...store.users,
      [username]: { ...user, password: String(newPassword) },
    },
  };
  saveStore(nextStore);
  return { ok: true, store: nextStore, message: 'Đã đổi mật khẩu thành công!' };
}

export function resetStudentPasswordLocal(store, targetUsername, newPassword) {
  if (!newPassword || String(newPassword).length < 4) {
    return { ok: false, error: 'Mật khẩu mới phải có ít nhất 4 ký tự.' };
  }
  const target = store.users?.[targetUsername];
  if (!target || target.role === 'teacher') {
    return { ok: false, error: 'Không tìm thấy tài khoản học sinh.' };
  }
  const nextStore = {
    ...store,
    users: {
      ...store.users,
      [targetUsername]: { ...target, password: String(newPassword) },
    },
  };
  saveStore(nextStore);
  return {
    ok: true,
    store: nextStore,
    message: `Đã đặt lại mật khẩu cho học sinh ${target.fullName} (@${target.username}).`,
  };
}

export function createTeacherLocal(store, { username, password, fullName, school, grade }) {
  const cleanUser = String(username || '').trim().toLowerCase().replace(/[^a-z0-9_.-]/g, '');
  if (cleanUser.length < 3) return { ok: false, error: 'Tên đăng nhập giáo viên cần ít nhất 3 ký tự.' };
  if (!password || String(password).length < 4) return { ok: false, error: 'Mật khẩu khởi tạo cần ít nhất 4 ký tự.' };
  if (!fullName || fullName.trim().length < 2) return { ok: false, error: 'Vui lòng nhập họ và tên giáo viên.' };
  if (store.users?.[cleanUser]) return { ok: false, error: 'Tên đăng nhập này đã tồn tại.' };
  const newTeacher = {
    username: cleanUser,
    password: String(password),
    fullName: fullName.trim(),
    role: 'teacher',
    school: String(school || 'THCS TP.HCM').trim(),
    grade: String(grade || 'GV phụ trách').trim(),
    createdAt: new Date().toISOString(),
    progress: createEmptyProgress(),
  };
  const nextStore = {
    ...store,
    users: { ...store.users, [cleanUser]: newTeacher },
  };
  saveStore(nextStore);
  return {
    ok: true,
    store: nextStore,
    teacher: newTeacher,
    message: `Đã tạo tài khoản giáo viên ${newTeacher.fullName} (@${newTeacher.username}).`,
  };
}

export function resetTeacherPasswordLocal(store, targetUsername, newPassword) {
  if (!newPassword || String(newPassword).length < 4) return { ok: false, error: 'Mật khẩu mới phải có ít nhất 4 ký tự.' };
  const target = store.users?.[targetUsername];
  if (!target || target.role !== 'teacher') return { ok: false, error: 'Không tìm thấy tài khoản giáo viên.' };
  const nextStore = {
    ...store,
    users: { ...store.users, [targetUsername]: { ...target, password: String(newPassword) } },
  };
  saveStore(nextStore);
  return { ok: true, store: nextStore, message: `Đã đặt lại mật khẩu cho giáo viên ${target.fullName} (@${target.username}).` };
}

export function deleteTeacherLocal(store, currentUsername, targetUsername) {
  if (targetUsername === currentUsername) return { ok: false, error: 'Không thể tự xóa tài khoản đang đăng nhập.' };
  if (targetUsername === 'giaovien') return { ok: false, error: 'Không thể xóa tài khoản giáo viên gốc (giaovien).' };
  const target = store.users?.[targetUsername];
  if (!target || target.role !== 'teacher') return { ok: false, error: 'Không tìm thấy tài khoản giáo viên.' };
  const nextUsers = { ...store.users };
  delete nextUsers[targetUsername];
  const nextStore = { ...store, users: nextUsers };
  saveStore(nextStore);
  return { ok: true, store: nextStore, message: `Đã xóa tài khoản giáo viên @${targetUsername}.` };
}

export function saveCustomProblemLocal(store, rawProblem) {
  const list = Array.isArray(store.customProblems) ? store.customProblems : [];
  const nextList = [rawProblem, ...list.filter((p) => p.id !== rawProblem.id)];
  const nextStore = { ...store, customProblems: nextList };
  saveStore(nextStore);
  return { ok: true, store: nextStore, problem: rawProblem, problems: nextList };
}

export function deleteCustomProblemLocal(store, problemId) {
  const nextList = (store.customProblems || []).filter((p) => p.id !== problemId);
  const nextStore = { ...store, customProblems: nextList };
  saveStore(nextStore);
  return { ok: true, store: nextStore, problems: nextList };
}
