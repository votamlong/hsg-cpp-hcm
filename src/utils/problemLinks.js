/**
 * Deep-link and shareable URL utilities for HSG C++ TP.HCM Online Judge.
 */
export function parseDeepLinkFromLocation() {
  if (typeof window === 'undefined') return { tab: null, problemId: null };
  try {
    const searchParams = new URLSearchParams(window.location.search || '');
    let tab = searchParams.get('tab');
    let problemId = searchParams.get('problem');

    if (!problemId && window.location.hash && window.location.hash.includes('?')) {
      const hashQuery = window.location.hash.slice(window.location.hash.indexOf('?'));
      const hashParams = new URLSearchParams(hashQuery);
      tab = tab || hashParams.get('tab');
      problemId = problemId || hashParams.get('problem');
    }

    return {
      tab: tab ? String(tab).trim() : null,
      problemId: problemId ? String(problemId).trim() : null,
    };
  } catch {
    return { tab: null, problemId: null };
  }
}

export function buildProblemLink(problemId) {
  const safeId = encodeURIComponent(String(problemId || '').trim());
  const query = `?tab=judge&problem=${safeId}`;
  if (typeof window === 'undefined') return query;
  const path = window.location.pathname || '/';
  return `${window.location.origin}${path}${query}`;
}

export function syncProblemUrl(tab, problemId = null) {
  if (typeof window === 'undefined' || !window.history?.replaceState) return;
  try {
    const url = new URL(window.location.href);
    if (tab === 'judge' && problemId) {
      url.searchParams.set('tab', 'judge');
      url.searchParams.set('problem', String(problemId));
    } else if (tab && tab !== 'dashboard') {
      url.searchParams.set('tab', tab);
      url.searchParams.delete('problem');
    } else {
      url.searchParams.delete('tab');
      url.searchParams.delete('problem');
    }
    window.history.replaceState({}, '', url.toString());
  } catch {
    // ignore URL update errors
  }
}

export async function copyTextToClipboard(text) {
  const str = String(text || '');
  if (!str) return false;
  try {
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(str);
      return true;
    }
  } catch {
    // fallback below
  }
  try {
    if (typeof document !== 'undefined') {
      const el = document.createElement('textarea');
      el.value = str;
      el.setAttribute('readonly', '');
      el.style.position = 'fixed';
      el.style.left = '-9999px';
      document.body.appendChild(el);
      el.select();
      const ok = document.execCommand('copy');
      document.body.removeChild(el);
      return ok;
    }
  } catch {
    return false;
  }
  return false;
}
