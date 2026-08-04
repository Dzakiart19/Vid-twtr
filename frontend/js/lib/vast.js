// ── VAST 3.0 pre-roll ad player (Hilltopads) ──────────────────────────────────
// Custom minimal implementation — cukup untuk 1 Linear ad + skip button.
// XML VAST diambil lewat backend proxy (/api/bh/vast-tag) untuk hindari CORS.

const VAST_ENDPOINT     = (window.BACKEND_URL || '') + '/api/bh/vast-tag';
const DEFAULT_SKIP_SEC  = 5;
const AD_LOAD_TIMEOUT_MS = 8_000;

function pingAll(urls = []) {
  urls.forEach(u => { try { new Image().src = u; } catch (_) {} });
}

function parseDurationToSeconds(str) {
  if (!str) return null;
  const m = String(str).match(/^(\d+):(\d+):(\d+)/);
  if (!m) return null;
  return (+m[1]) * 3600 + (+m[2]) * 60 + (+m[3]);
}

function parseVastXml(doc) {
  const linear = doc.querySelector('Linear');
  if (!linear) return null;

  const mediaFiles = [...doc.querySelectorAll('MediaFile')]
    .map(mf => ({ url: (mf.textContent || '').trim(), type: mf.getAttribute('type') || '' }))
    .filter(mf => mf.url);
  const media = mediaFiles.find(m => m.type.includes('mp4')) || mediaFiles[0];
  if (!media) return null;

  const impressions  = [...doc.querySelectorAll('Impression')].map(n => (n.textContent || '').trim()).filter(Boolean);
  const clickThrough = doc.querySelector('ClickThrough')?.textContent?.trim() || null;

  const tracking = {};
  doc.querySelectorAll('Tracking').forEach(t => {
    const event = t.getAttribute('event');
    const url   = (t.textContent || '').trim();
    if (!event || !url) return;
    (tracking[event] ||= []).push(url);
  });

  return {
    mediaUrl:    media.url,
    impressions,
    clickThrough,
    tracking,
    durationSec: parseDurationToSeconds(doc.querySelector('Linear > Duration')?.textContent?.trim()),
    skipSec:     parseDurationToSeconds(linear.getAttribute('skipoffset')),
  };
}

async function fetchVast() {
  const resp = await fetch(VAST_ENDPOINT, { cache: 'no-store' });
  const xml  = await resp.text();
  const doc  = new DOMParser().parseFromString(xml, 'application/xml');
  if (doc.querySelector('parsererror')) throw new Error('VAST parse error');
  return parseVastXml(doc);
}

// ── playPrerollAd(container, onDone) ──────────────────────────────────────────
// Render ad di dalam `container` (harus position:relative). Panggil `onDone()`
// setelah ad selesai, di-skip, gagal parse, atau timeout — fail-open ke video asli.
export async function playPrerollAd(container, onDone) {
  let ad = null;
  try { ad = await fetchVast(); } catch (e) { console.warn('[VAST] gagal load:', e.message); }

  if (!ad) { onDone(); return; }

  const wrap = document.createElement('div');
  wrap.className = 'absolute inset-0 z-30 bg-black cursor-pointer';
  wrap.innerHTML = `
    <video id="vastVideo" class="w-full h-full object-contain bg-black" playsinline></video>
    <div class="absolute top-2 left-2 text-[10px] font-semibold text-white/80 bg-black/60 px-2 py-0.5 rounded">Iklan</div>
    <div id="vastCountdown" class="absolute bottom-3 right-3 text-[11px] font-semibold text-white/90 bg-black/60 px-2.5 py-1 rounded-lg"></div>
    <button id="vastSkipBtn" class="hidden absolute bottom-3 right-3 bg-white hover:bg-zinc-200 text-black text-xs font-bold px-3 py-1.5 rounded-lg">Lewati Iklan ▶</button>
  `;
  container.appendChild(wrap);

  const video     = wrap.querySelector('#vastVideo');
  const skipBtn   = wrap.querySelector('#vastSkipBtn');
  const countdown = wrap.querySelector('#vastCountdown');

  let done = false;
  let countdownTimer = null;

  const safetyTimer = setTimeout(() => {
    console.warn('[VAST] timeout load ad, skip ke video asli');
    finish();
  }, AD_LOAD_TIMEOUT_MS);

  function finish() {
    if (done) return;
    done = true;
    clearTimeout(safetyTimer);
    clearInterval(countdownTimer);
    wrap.remove();
    onDone();
  }

  const firedQuartiles = new Set();
  video.addEventListener('timeupdate', () => {
    if (!video.duration) return;
    const pct = video.currentTime / video.duration;
    [['firstQuartile', 0.25], ['midpoint', 0.5], ['thirdQuartile', 0.75]].forEach(([name, at]) => {
      if (pct >= at && !firedQuartiles.has(name)) {
        firedQuartiles.add(name);
        pingAll(ad.tracking[name]);
      }
    });
  });

  video.addEventListener('loadedmetadata', () => {
    clearTimeout(safetyTimer);
    pingAll(ad.impressions);
    pingAll(ad.tracking.start);

    const dur     = video.duration || ad.durationSec || 0;
    const skipSec = ad.skipSec ?? DEFAULT_SKIP_SEC;
    if (skipSec >= dur) return; // ad terlalu pendek untuk di-skip

    let remaining = Math.ceil(skipSec);
    countdown.textContent = `Lewati dalam ${remaining}d`;
    countdownTimer = setInterval(() => {
      remaining--;
      if (remaining <= 0) {
        clearInterval(countdownTimer);
        countdown.classList.add('hidden');
        skipBtn.classList.remove('hidden');
      } else {
        countdown.textContent = `Lewati dalam ${remaining}d`;
      }
    }, 1000);
  });

  video.addEventListener('ended', () => { pingAll(ad.tracking.complete); finish(); });
  video.addEventListener('error', () => { pingAll(ad.tracking.error); finish(); });

  skipBtn.addEventListener('click', e => {
    e.stopPropagation();
    pingAll(ad.tracking.skip);
    finish();
  });

  wrap.addEventListener('click', e => {
    if (e.target === skipBtn) return;
    if (ad.clickThrough) {
      pingAll(ad.tracking.click);
      window.open(ad.clickThrough, '_blank', 'noopener');
    }
  });

  video.src = ad.mediaUrl;
  video.play().catch(() => { /* autoplay diblokir browser — user bisa tap video utk lanjut */ });
}
