import {
  analyzeTeamSelectionWithGemini,
  generateHsgProblemWithGemini,
} from '../../worker/geminiAi.js';

const TOKEN_KEY = 'hsg_cpp_hcm_token_v1';
const GEMINI_KEY_STORAGE = 'hsg_cpp_hcm_gemini_key_v1';
const CLOUD_WORKER_URL = 'https://hsg-cpp-hcm.votamlong.workers.dev';

export function getSavedGeminiKey() {
  try {
    return localStorage.getItem(GEMINI_KEY_STORAGE) || '';
  } catch {
    return '';
  }
}

export function setSavedGeminiKey(key) {
  try {
    if (key) localStorage.setItem(GEMINI_KEY_STORAGE, String(key).trim());
    else localStorage.removeItem(GEMINI_KEY_STORAGE);
  } catch {
    // ignore
  }
}

let backendState = {
  initialized: false,
  liveDb: false,
  mode: 'checking',
  repo: null,
  apiBase: '',
};
let initPromise = null;

export function getStoredToken() {
  try {
    return localStorage.getItem(TOKEN_KEY) || '';
  } catch {
    return '';
  }
}

export function setStoredToken(token) {
  try {
    if (token) localStorage.setItem(TOKEN_KEY, token);
    else localStorage.removeItem(TOKEN_KEY);
  } catch {
    // ignore storage errors
  }
}

export function getBackendState() {
  return backendState;
}

export async function initBackendMode() {
  if (initPromise) return initPromise;

  initPromise = (async () => {
    const host = typeof window !== 'undefined' ? window.location.hostname || '' : '';
    const port = typeof window !== 'undefined' ? window.location.port || '' : '';
    const isLocal = host === 'localhost' || host === '127.0.0.1';

    const candidates = isLocal
      ? [port === '5173' || port === '3001' ? '' : 'http://localhost:3001']
      : host.endsWith('.github.io')
      ? [CLOUD_WORKER_URL]
      : [''];

    for (const base of candidates) {
      try {
        const ctrl = new AbortController();
        const t = setTimeout(() => ctrl.abort(), 3000);
        const res = await fetch(`${base}/api/health`, { signal: ctrl.signal });
        clearTimeout(t);
        if (res.ok) {
          const data = await res.json();
          if (data?.liveDb) {
            backendState = {
              initialized: true,
              liveDb: true,
              mode: data.mode || 'github-db',
              repo: data.repo || null,
              hasServerGeminiKey: Boolean(data.hasServerGeminiKey),
              apiBase: base,
            };
            return backendState;
          }
          backendState = {
            initialized: true,
            liveDb: false,
            mode: 'static-fallback',
            repo: null,
            apiBase: base,
          };
          return backendState;
        }
      } catch {
        // fallback to localStorage mode
      }
    }

    backendState = {
      initialized: true,
      liveDb: false,
      mode: host.endsWith('.github.io') ? 'github-pages-static' : 'static-fallback',
      repo: null,
      apiBase: '',
    };
    return backendState;
  })();

  return initPromise;
}

async function apiFetch(path, options = {}) {
  await initBackendMode();
  if (!backendState.liveDb) {
    throw new Error('LIVE_DB_UNAVAILABLE');
  }
  const token = getStoredToken();
  const headers = { ...(options.headers || {}) };
  if (token) headers.Authorization = `Bearer ${token}`;
  if (options.body && !headers['Content-Type']) {
    headers['Content-Type'] = 'application/json';
  }
  const res = await fetch(`${backendState.apiBase}${path}`, { ...options, headers });
  const ct = res.headers.get('content-type') || '';
  const data = ct.includes('application/json') ? await res.json() : {};
  if (!res.ok) {
    throw new Error(data.error || `Lỗi máy chủ (${res.status})`);
  }
  return data;
}

export async function apiLogin(creds) {
  return apiFetch('/api/auth/login', { method: 'POST', body: JSON.stringify(creds) });
}

export async function apiRegister(info) {
  return apiFetch('/api/auth/register', { method: 'POST', body: JSON.stringify(info) });
}

export async function apiGetMe() {
  return apiFetch('/api/auth/me');
}

export async function apiChangePassword(payload) {
  return apiFetch('/api/auth/change-password', { method: 'POST', body: JSON.stringify(payload) });
}

export async function apiSaveProgress(progress) {
  return apiFetch('/api/progress', { method: 'PUT', body: JSON.stringify({ progress }) });
}

export async function apiTeacherStudents() {
  return apiFetch('/api/teacher/students');
}

export async function apiTeacherImportReports(reports) {
  return apiFetch('/api/teacher/import-reports', { method: 'POST', body: JSON.stringify({ reports }) });
}

export async function apiResetStudentPassword(username, newPassword) {
  return apiFetch(`/api/teacher/students/${encodeURIComponent(username)}/reset-password`, {
    method: 'POST',
    body: JSON.stringify({ newPassword }),
  });
}

export async function apiTeacherAccounts() {
  return apiFetch('/api/teacher/teachers');
}

export async function apiCreateTeacherAccount(payload) {
  return apiFetch('/api/teacher/teachers', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function apiResetTeacherAccountPassword(username, newPassword) {
  return apiFetch(`/api/teacher/teachers/${encodeURIComponent(username)}/reset-password`, {
    method: 'POST',
    body: JSON.stringify({ newPassword }),
  });
}

export async function apiDeleteTeacherAccount(username) {
  return apiFetch(`/api/teacher/teachers/${encodeURIComponent(username)}`, {
    method: 'DELETE',
  });
}

export async function apiGetCustomProblems() {
  return apiFetch('/api/problems');
}

export async function apiSaveCustomProblem(problem) {
  return apiFetch('/api/teacher/problems', {
    method: 'POST',
    body: JSON.stringify({ problem }),
  });
}

export async function apiDeleteCustomProblem(problemId) {
  return apiFetch(`/api/teacher/problems/${encodeURIComponent(problemId)}`, {
    method: 'DELETE',
  });
}

export async function apiGenerateAiProblem(payload) {
  await initBackendMode();
  if (backendState.liveDb && getStoredToken()) {
    return apiFetch('/api/teacher/ai/generate-problem', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }
  return generateHsgProblemWithGemini(payload);
}

export async function apiAnalyzeTeamSelection(payload) {
  await initBackendMode();
  if (backendState.liveDb && getStoredToken()) {
    return apiFetch('/api/teacher/ai/analyze-students', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }
  return analyzeTeamSelectionWithGemini(payload);
}
