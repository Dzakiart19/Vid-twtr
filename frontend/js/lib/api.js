// ── API wrappers — semua fetch ke backend (monsnode.com) ──────────────────────
// window.BACKEND_URL di-set oleh /config.js:
//   '' (relative) saat di Replit dev/preview
//   'https://xxx.replit.app' saat frontend di Firebase production
const BASE = (window.BACKEND_URL || '') + '/api/bh';

async function get(url, ms = 20_000) {
  const ctrl  = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), ms);
  try {
    const resp = await fetch(url, { signal: ctrl.signal });
    if (!resp.ok) {
      let msg = `HTTP ${resp.status}`;
      try {
        const body = await resp.json();
        if (body?.error) msg = body.error;
      } catch { /* ignore */ }
      throw new Error(msg);
    }
    return await resp.json();
  } finally {
    clearTimeout(timer);
  }
}

export const fetchVideos      = (page)          => get(`${BASE}/videos?page=${page}`);
export const fetchRanking     = (period, page)  => get(`${BASE}/ranking?period=${encodeURIComponent(period)}&page=${page}`);
export const fetchSearch      = (q, page)       => get(`${BASE}/search?q=${encodeURIComponent(q)}&page=${page}`);
export const fetchVideoDetail = (slug)          => get(`${BASE}/video/${encodeURIComponent(slug)}`, 25_000);
export const fetchEmbed       = (slug)          => get(`${BASE}/video/${encodeURIComponent(slug)}/embed`, 15_000);
