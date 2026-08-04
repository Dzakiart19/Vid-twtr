import { escHtml, escAttr } from './utils.js';

// ── Video card (grid) — monsnode: username sebagai label ──────────────────────
export function buildCard(v) {
  const thumb    = v.thumbnail || '';
  const username = escHtml(v.username || v.title || 'anon');
  return `
    <a href="/video/${v.slug}" class="group block hover-card">
      <div class="relative aspect-video rounded-lg sm:rounded-xl overflow-hidden border border-zinc-700/50 group-hover:border-blue-500/60 transition-colors" style="background:#2a2a2a">
        ${thumb ? `<img src="${escAttr(thumb)}" alt="${username}" class="thumb-img h-full w-full object-cover" loading="lazy" referrerpolicy="no-referrer" onerror="this.style.display='none'">` : ''}
        <div class="absolute inset-0 bg-gradient-to-t from-[#1e1e1e]/70 via-transparent to-transparent"></div>
        <div class="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
          <div class="w-10 h-10 rounded-full bg-blue-500/80 flex items-center justify-center">
            <svg class="w-5 h-5 text-white ml-0.5" fill="currentColor" viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg>
          </div>
        </div>
      </div>
      <div class="mt-1.5 sm:mt-2 px-0.5 flex items-center gap-1.5">
        <svg class="w-3 h-3 text-blue-400 shrink-0" fill="currentColor" viewBox="0 0 24 24"><path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-4.714-6.231-5.401 6.231H2.744l7.73-8.835L1.254 2.25H8.08l4.266 5.638L18.244 2.25zm-1.161 17.52h1.833L7.084 4.126H5.117L17.083 19.77z"/></svg>
        <h3 class="text-[11px] sm:text-[12px] font-semibold text-zinc-300 leading-snug line-clamp-1 group-hover:text-white transition-colors">@${username}</h3>
      </div>
    </a>`;
}

// ── Related card — list (desktop sidebar) ─────────────────────────────────────
export function buildRelatedCardList(v) {
  const thumb    = v.thumbnail || '';
  const username = escHtml(v.username || v.title || 'anon');
  return `
    <a href="/video/${v.slug}" class="flex gap-2 sm:gap-3 group rounded-xl hover:bg-zinc-800/40 p-2 -mx-2 transition-colors">
      <div class="relative w-[120px] sm:w-[140px] shrink-0 aspect-video rounded-lg overflow-hidden bg-zinc-800 border border-zinc-700/50">
        ${thumb ? `<img src="${escAttr(thumb)}" alt="${username}" class="w-full h-full object-cover" loading="lazy" referrerpolicy="no-referrer" onerror="this.style.display='none'">` : ''}
      </div>
      <div class="flex-1 min-w-0 py-0.5">
        <div class="flex items-center gap-1 mb-0.5">
          <svg class="w-2.5 h-2.5 text-blue-400 shrink-0" fill="currentColor" viewBox="0 0 24 24"><path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-4.714-6.231-5.401 6.231H2.744l7.73-8.835L1.254 2.25H8.08l4.266 5.638L18.244 2.25zm-1.161 17.52h1.833L7.084 4.126H5.117L17.083 19.77z"/></svg>
          <h4 class="text-[12px] font-semibold text-zinc-100 group-hover:text-white line-clamp-1 leading-snug">@${username}</h4>
        </div>
        <p class="text-[10px] text-zinc-500">Twitter video</p>
      </div>
    </a>`;
}

// ── Related card — grid (mobile) ──────────────────────────────────────────────
export function buildRelatedCardGrid(v) {
  const thumb    = v.thumbnail || '';
  const username = escHtml(v.username || v.title || 'anon');
  return `
    <a href="/video/${v.slug}" class="group block">
      <div class="relative aspect-video rounded-lg overflow-hidden border border-zinc-700/50 group-hover:border-blue-500/60 transition-colors" style="background:#2a2a2a">
        ${thumb ? `<img src="${escAttr(thumb)}" alt="${username}" class="h-full w-full object-cover" loading="lazy" referrerpolicy="no-referrer" onerror="this.style.display='none'">` : ''}
        <div class="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
          <div class="w-8 h-8 rounded-full bg-blue-500/80 flex items-center justify-center">
            <svg class="w-4 h-4 text-white ml-0.5" fill="currentColor" viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg>
          </div>
        </div>
      </div>
      <div class="mt-1.5 flex items-center gap-1">
        <svg class="w-2.5 h-2.5 text-blue-400 shrink-0" fill="currentColor" viewBox="0 0 24 24"><path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-4.714-6.231-5.401 6.231H2.744l7.73-8.835L1.254 2.25H8.08l4.266 5.638L18.244 2.25zm-1.161 17.52h1.833L7.084 4.126H5.117L17.083 19.77z"/></svg>
        <h4 class="text-[11px] font-semibold text-zinc-300 line-clamp-1 leading-snug group-hover:text-white">@${username}</h4>
      </div>
    </a>`;
}

// ── Skeleton ──────────────────────────────────────────────────────────────────
export function showSkeleton(count = 20) {
  const grid = document.getElementById('videoGrid');
  const skel = document.getElementById('skeletonGrid');
  const tmpl = document.getElementById('skeletonTemplate');

  let html = '';
  for (let i = 0; i < count; i++) html += tmpl.outerHTML.replace('id="skeletonTemplate"', '');
  skel.innerHTML = tmpl.outerHTML + html;
  skel.classList.remove('hidden');
  grid.classList.add('hidden');
  document.getElementById('emptyState')?.classList.add('hidden');
  document.getElementById('errorState')?.classList.add('hidden');
  document.getElementById('pagination')?.classList.add('hidden');
}

export function hideSkeleton() {
  document.getElementById('skeletonGrid').classList.add('hidden');
  document.getElementById('videoGrid').classList.remove('hidden');
}
