// Ranking nav — menggantikan kategori (monsnode tidak punya kategori)

const RANKING_PERIODS = [
  { value: '24h', label: '24 Jam', emoji: '⏰' },
  { value: '3d',  label: '3 Hari', emoji: '📅' },
  { value: '7d',  label: '1 Minggu', emoji: '📆' },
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
  a.innerHTML = `<span>${p.emoji}</span><span>${p.label}</span>`;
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
  a.innerHTML = `<span>${p.emoji}</span><span>${p.label}</span>`;
  return a;
}
