// Ranking nav — menggantikan kategori (monsnode tidak punya kategori)

// Monochrome SVG icons untuk ranking periods
const ICONS = {
  '24h': `<svg class="w-3.5 h-3.5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>`,
  '3d':  `<svg class="w-3.5 h-3.5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>`,
  '7d':  `<svg class="w-3.5 h-3.5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="23 6 13.5 15.5 8.5 10.5 1 18"/><polyline points="17 6 23 6 23 12"/></svg>`,
};

const RANKING_PERIODS = [
  { value: '24h', label: '24 Jam' },
  { value: '3d',  label: '3 Hari' },
  { value: '7d',  label: '1 Minggu' },
];

// ── Render nav items ──────────────────────────────────────────────────────────
export function loadAndRenderNav(currentRanking) {
  // Desktop nav
  const desktopNav = document.getElementById('desktopNav');
  if (desktopNav) {
    RANKING_PERIODS.forEach(p => {
      desktopNav.appendChild(makeDesktopLink(p, currentRanking));
    });
  }

  // Mobile sidebar
  const sidebarNav = document.getElementById('sidebarNav');
  if (sidebarNav) {
    RANKING_PERIODS.forEach(p => {
      sidebarNav.appendChild(makeSidebarLink(p, currentRanking));
    });
  }
}

// ── Update active states ──────────────────────────────────────────────────────
export function updateActiveStates(currentRanking) {
  document.querySelectorAll('.ranking-link').forEach(a => {
    const on = a.dataset.ranking === currentRanking;
    a.classList.toggle('bg-zinc-700/60',      on);
    a.classList.toggle('text-white',           on);
    a.classList.toggle('border-blue-500/50',  on);
    a.classList.toggle('bg-zinc-800/40',      !on);
    a.classList.toggle('text-zinc-300/70',    !on);
    a.classList.toggle('border-zinc-600/30',  !on);
  });

  document.querySelectorAll('.sidebar-ranking-link').forEach(a => {
    const on = a.dataset.ranking === currentRanking;
    a.classList.toggle('text-white',        on);
    a.classList.toggle('bg-zinc-700/40',    on);
    a.classList.toggle('text-zinc-300/60', !on);
  });

  const homeLink = document.getElementById('mobileHomeLink');
  if (homeLink) {
    const homeActive = !currentRanking;
    homeLink.classList.toggle('text-zinc-300',    homeActive);
    homeLink.classList.toggle('text-zinc-500/60', !homeActive);
  }
}

// ── Link builders ─────────────────────────────────────────────────────────────
function makeDesktopLink(p, active) {
  const a = document.createElement('a');
  a.href           = `/?ranking=${p.value}`;
  a.dataset.ranking = p.value;
  a.className      = `ranking-link shrink-0 flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-all border ${
    active === p.value
      ? 'border-blue-500/50 bg-zinc-700/60 text-white'
      : 'border-zinc-600/30 bg-zinc-800/40 text-zinc-300/70 hover:bg-zinc-700/40 hover:text-zinc-100'
  }`;
  a.innerHTML = `${ICONS[p.value]}<span>${p.label}</span>`;
  return a;
}

function makeSidebarLink(p, active) {
  const a = document.createElement('a');
  a.href           = `/?ranking=${p.value}`;
  a.dataset.ranking = p.value;
  a.className      = `sidebar-ranking-link flex items-center gap-3 rounded-xl px-4 py-2.5 text-sm font-semibold transition-colors ${
    active === p.value
      ? 'text-white bg-zinc-700/40'
      : 'text-zinc-300/60 hover:bg-zinc-700/40 hover:text-white'
  }`;
  a.innerHTML = `<span class="w-4 h-4 shrink-0 flex items-center justify-center">${ICONS[p.value]}</span><span>${p.label}</span>`;
  return a;
}
