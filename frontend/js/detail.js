// Detail page — X (Twitter) Video Tools (monsnode.com mirror)
import { fetchVideoDetail, fetchEmbed }             from './lib/api.js';
import { buildRelatedCardGrid, buildRelatedCardList } from './lib/cards.js';
import { escHtml, escAttr }                          from './lib/utils.js';
import { playPrerollAd }                             from './lib/vast.js';

// ── DOM refs ──────────────────────────────────────────────────────────────────
const loadingState = document.getElementById('loadingState');
const videoContent = document.getElementById('videoContent');
const errorState   = document.getElementById('errorState');
const errorMsg     = document.getElementById('errorMsg');

// ── Slug dari /video/SLUG ─────────────────────────────────────────────────────
function getSlug() {
  const m = location.pathname.match(/\/video\/(.+)/);
  return m ? m[1] : null;
}

// ── Load & render ─────────────────────────────────────────────────────────────
async function loadDetail() {
  const slug = getSlug();
  if (!slug) { showError('Slug video tidak ditemukan'); return; }

  loadingState.classList.remove('hidden');
  videoContent.classList.add('hidden');
  errorState.classList.add('hidden');

  try {
    const data = await fetchVideoDetail(slug);
    if (!data?.slug) throw new Error('Data video tidak valid');
    renderVideo(data);
  } catch (e) {
    showError(e.message);
  }
}

function showError(msg) {
  loadingState.classList.add('hidden');
  videoContent.classList.add('hidden');
  errorState.classList.remove('hidden');
  errorMsg.textContent = msg;
}

function renderVideo(data) {
  loadingState.classList.add('hidden');
  videoContent.classList.remove('hidden');

  // Meta
  const username = data.username || data.title || 'unknown';
  document.getElementById('pageTitle').textContent   = `@${username} — X VideoTools`;
  document.getElementById('pageMeta').setAttribute('content', `Video Twitter dari @${username} di X VideoTools.`);

  // ── SEO: OG / Twitter Card / JSON-LD VideoObject ──────────────────────
  const pageUrl    = window.location.origin + window.location.pathname;
  const thumbProxy = data.thumbnail
    ? `${window.BACKEND_URL || ''}/api/bh/proxy-thumb?url=${encodeURIComponent(data.thumbnail)}`
    : '';

  // Helper: update <meta> content by id
  const setMeta = (id, val) => { const el = document.getElementById(id); if (el) el.setAttribute('content', val); };

  // Canonical
  const canon = document.getElementById('canonicalTag');
  if (canon) canon.href = pageUrl;

  // Open Graph
  setMeta('ogTitle',       `@${username} — X VideoTools`);
  setMeta('ogDescription', `Video Twitter dari @${username} di X VideoTools.`);
  setMeta('ogUrl',         pageUrl);
  if (thumbProxy) setMeta('ogImage', thumbProxy);

  // Twitter Card
  setMeta('twitterTitle',       `@${username} — X VideoTools`);
  setMeta('twitterDescription', `Video Twitter dari @${username}.`);
  if (thumbProxy) setMeta('twitterImage', thumbProxy);

  // JSON-LD VideoObject
  const jsonLdEl = document.getElementById('jsonLdVideo');
  if (jsonLdEl) {
    jsonLdEl.textContent = JSON.stringify({
      "@context": "https://schema.org",
      "@type": "VideoObject",
      "name": `@${username}`,
      "description": `Video Twitter dari @${username}`,
      "thumbnailUrl": thumbProxy ? [thumbProxy] : [],
      "contentUrl": pageUrl,
      "embedUrl": pageUrl,
      "url": pageUrl,
      "uploadDate": new Date().toISOString().split('T')[0],
      "inLanguage": "id-ID",
      "author": {
        "@type": "Person",
        "name": `@${username}`,
        "url": `https://x.com/${username}`
      },
      "publisher": {
        "@type": "Organization",
        "name": "X VideoTools",
        "url": window.location.origin
      }
    });
  }

  // Thumbnail
  const thumbEl = document.getElementById('playerThumb');
  if (data.thumbnail) { thumbEl.src = data.thumbnail; thumbEl.alt = username; }
  else thumbEl.style.display = 'none';

  // Username label
  const titleEl = document.getElementById('videoTitle');
  if (titleEl) titleEl.innerHTML = `
    <span class="flex items-center gap-2">
      <svg class="w-5 h-5 text-blue-400 shrink-0" fill="currentColor" viewBox="0 0 24 24">
        <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-4.714-6.231-5.401 6.231H2.744l7.73-8.835L1.254 2.25H8.08l4.266 5.638L18.244 2.25zm-1.161 17.52h1.833L7.084 4.126H5.117L17.083 19.77z"/>
      </svg>
      @${escHtml(username)}
    </span>`;

  // Hide meta fields (no duration / date / categories from monsnode)
  document.getElementById('videoViews')?.classList.add('hidden');
  document.getElementById('videoLikes')?.classList.add('hidden');
  document.getElementById('videoTime')?.classList.add('hidden');
  document.getElementById('videoPosted')?.classList.add('hidden');
  document.getElementById('videoCategories')?.classList.add('hidden');
  document.getElementById('videoDesc')?.classList.add('hidden');

  // Tweet link — disembunyikan agar pengunjung stay di web
  document.getElementById('tweetLink')?.classList.add('hidden');

  // ── Player setup ──────────────────────────────────────────────────────
  const overlay = document.getElementById('playerOverlay');
  const frame   = document.getElementById('playerFrame');
  const noEmbed = document.getElementById('noEmbed');
  const playBtn = document.getElementById('playBtn');

  // Video URL dilewatkan melalui proxy backend
  // Root cause: video.twimg.com return 403 jika Referer dari domain asing.
  // Fix: gunakan /api/bh/proxy-video?url=... agar backend fetch tanpa Referer.
  function toProxyUrl(rawUrl) {
    if (!rawUrl) return null;
    const base = (window.BACKEND_URL || '') + '/api/bh/proxy-video';
    return `${base}?url=${encodeURIComponent(rawUrl)}`;
  }

  const proxyVideoUrl = toProxyUrl(data.videoUrl);
  const videoPromise  = proxyVideoUrl
    ? Promise.resolve({ embedUrl: proxyVideoUrl, type: 'direct' })
    : fetchEmbed(data.slug)
        .then(r => ({ embedUrl: toProxyUrl(r.embedUrl) || null, type: 'direct' }))
        .catch(() => ({ embedUrl: null, type: 'iframe' }));

  overlay.addEventListener('click', async () => {
    playBtn.innerHTML = `<svg class="w-8 h-8 text-white animate-spin" fill="none" viewBox="0 0 24 24">
      <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"/>
      <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z"/></svg>`;
    overlay.style.display = 'none';

    // Pre-roll VAST ad dulu (fail-open: kalau gagal/timeout, langsung lanjut ke video asli)
    playPrerollAd(overlay.parentElement, async () => {
      try {
        const { embedUrl, type } = await videoPromise;
        if (embedUrl) showEmbed(embedUrl, type, data);
        else showNoEmbed(data);
      } catch { showNoEmbed(data); }
    });
  });

  function showEmbed(url, type, d) {
    overlay.style.display = 'none';
    frame.classList.remove('hidden');

    const isMP4  = url.includes('.mp4') || url.includes('.webm');
    const isM3U8 = url.includes('.m3u8');

    if (type === 'direct' || isMP4 || isM3U8) {
      const video       = document.createElement('video');
      video.controls    = true;
      video.autoplay    = true;
      video.playsInline = true;
      video.style.cssText = 'width:100%;height:100%;background:#000';

      if (isM3U8 && typeof Hls !== 'undefined' && Hls.isSupported()) {
        const hls = new Hls({ enableWorker: false });
        hls.loadSource(url);
        hls.attachMedia(video);
      } else {
        video.src = url;
      }
      frame.innerHTML = '';
      frame.appendChild(video);
      video.play().catch(() => {});
    } else {
      frame.innerHTML = `<iframe
        src="${escAttr(url)}"
        width="100%" height="100%"
        frameborder="0" scrolling="no"
        allowfullscreen
        allow="autoplay; fullscreen; picture-in-picture"
      ></iframe>`;
    }
  }

  function showNoEmbed(d) {
    overlay.style.display = 'none';
    noEmbed.classList.remove('hidden');
    noEmbed.classList.add('flex');
    const extLink = document.getElementById('watchExternalLink');
    if (extLink) extLink.href = `https://monsnode.com/v${d.slug}`;
  }

  // ── Related videos ────────────────────────────────────────────────────
  const relatedList   = document.getElementById('relatedList');
  const mobileRelated = document.getElementById('mobileRelated');
  if (data.related?.length) {
    relatedList.innerHTML   = data.related.map(buildRelatedCardList).join('');
    mobileRelated.innerHTML = data.related.slice(0, 8).map(buildRelatedCardGrid).join('');
  } else {
    relatedList.innerHTML = '<p class="text-zinc-500/50 text-sm">Tidak ada video terkait</p>';
  }
}

// ── Search ────────────────────────────────────────────────────────────────────
document.getElementById('searchToggle').addEventListener('click', () => {
  const bar = document.getElementById('searchBar');
  bar.classList.toggle('hidden');
  if (!bar.classList.contains('hidden')) document.getElementById('searchInput').focus();
});

document.getElementById('searchForm').addEventListener('submit', e => {
  e.preventDefault();
  const q = document.getElementById('searchInput').value.trim();
  if (q) window.location.href = `/?q=${encodeURIComponent(q)}`;
});

// ── Expose ke global ──────────────────────────────────────────────────────────
window.loadDetail = loadDetail;

// ── Boot ──────────────────────────────────────────────────────────────────────
loadDetail();
