// Nav — Terbaru (home) + Populer (ranking) dengan sub-period tabs

// Monochrome SVG icons
const ICONS = {
  home:  `<svg class="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="currentColor"><path d="M11.47 3.84a.75.75 0 011.06 0l8.69 8.69a.75.75 0 101.06-1.06l-8.689-8.69a2.25 2.25 0 00-3.182 0l-8.69 8.69a.75.75 0 001.061 1.06l8.69-8.69z"/><path d="M12 5.432l8.159 8.159c.03.03.06.058.091.086v6.198c0 1.035-.84 1.875-1.875 1.875H15a.75.75 0 01-.75-.75v-4.5a.75.75 0 00-.75-.75h-3a.75.75 0 00-.75.75V21a.75.75 0 01-.75.75H5.625a1.875 1.875 0 01-1.875-1.875v-6.198a2.29 2.29 0 00.091-.086L12 5.43z"/></svg>`,
  bolt:  `<svg class="w-3.5 h-3.5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z"/></svg>`,
  clock: `<svg class="w-3.5 h-3.5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>`,
  cal3:  `<svg class="w-3.5 h-3.5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>`,
  trend: `<svg class="w-3.5 h-3.5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="23 6 13.5 15.5 8.5 10.5 1 18"/><polyline points="17 6 23 6 23 12"/></svg>`,
};

const RANKING_PERIODS = [
  { value: '24h', label: '24 Jam', icon: 'clock' },
  { value: '3d',  label: '3 Hari', icon: 'cal3'  },
  { value: '7d',  label: '1 Minggu', icon: 'trend' },
];

// ── Render nav items ──────────────────────────────────────────────────────────
export function loadAndRenderNav(currentRanking) {
  // Desktop period sub-nav (rendered into #desktopPeriodNav)
  const desktopPeriodNav = document.getElementById('desktopPeriodNav');
  if (desktopPeriodNav) {
    desktopPeriodNav.innerHTML = '';
    RANKING_PERIODS.forEach(p => {
      desktopPeriodNav.appendChild(makeDesktopPeriodLink(p, currentRanking));
    });
  }

  // Show/hide period sub-nav row
  const periodSubNav = document.getElementById('periodSubNav');
  if (periodSubNav) {
    if (currentRanking) {
      periodSubNav.classList.remove('hidden');
    } else {
      periodSubNav.classList.add('hidden');
    }
  }

  // Mobile sidebar period sub-items
  const sidebarPeriodNav = document.getElementById('sidebarPeriodNav');
  if (sidebarPeriodNav) {
    sidebarPeriodNav.innerHTML = '';
    RANKING_PERIODS.forEach(p => {
      sidebarPeriodNav.appendChild(makeSidebarPeriodLink(p, currentRanking));
    });
    // Show period sub-items when ranking is active
    if (currentRanking) {
      sidebarPeriodNav.classList.remove('hidden');
    } else {
      sidebarPeriodNav.classList.add('hidden');
    }
  }
}

// ── Update active states ──────────────────────────────────────────────────────
export function updateActiveStates(currentRanking) {
  const isPopuler = !!currentRanking;

  // Desktop: homeLink
  const homeLink = document.getElementById('homeLink');
  if (homeLink) {
    homeLink.className = `shrink-0 flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-all border ${
      !isPopuler
        ? 'border-blue-500/50 bg-zinc-700/60 text-white'
        : 'border-zinc-600/30 bg-zinc-800/40 text-zinc-300/70 hover:bg-zinc-700/40 hover:text-zinc-100'
    }`;
  }

  // Desktop: populerLink
  const populerLink = document.getElementById('populerLink');
  if (populerLink) {
    populerLink.className = `shrink-0 flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-all border ${
      isPopuler
        ? 'border-blue-500/50 bg-zinc-700/60 text-white'
        : 'border-zinc-600/30 bg-zinc-800/40 text-zinc-300/70 hover:bg-zinc-700/40 hover:text-zinc-100'
    }`;
  }

  // Desktop period tabs active state
  document.querySelectorAll('.period-link').forEach(a => {
    const on = a.dataset.period === currentRanking;
    a.className = `period-link shrink-0 flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-semibold transition-all ${
      on
        ? 'bg-blue-600/20 text-blue-400 ring-1 ring-blue-500/40'
        : 'text-zinc-400 hover:text-zinc-200 hover:bg-zinc-700/40'
    }`;
  });

  // Sidebar: home
  const sidebarHomeLink = document.getElementById('sidebarHomeLink');
  if (sidebarHomeLink) {
    sidebarHomeLink.className = `flex items-center gap-3 rounded-xl px-4 py-2.5 text-sm font-semibold transition-colors ${
      !isPopuler
        ? 'text-white bg-zinc-700/40'
        : 'text-zinc-300/60 hover:bg-zinc-700/40 hover:text-white'
    }`;
  }

  // Sidebar: populer
  const sidebarPopulerLink = document.getElementById('sidebarPopulerLink');
  if (sidebarPopulerLink) {
    sidebarPopulerLink.className = `flex items-center gap-3 rounded-xl px-4 py-2.5 text-sm font-semibold transition-colors ${
      isPopuler
        ? 'text-white bg-zinc-700/40'
        : 'text-zinc-300/60 hover:bg-zinc-700/40 hover:text-white'
    }`;
  }

  // Sidebar period sub-items
  document.querySelectorAll('.sidebar-period-link').forEach(a => {
    const on = a.dataset.period === currentRanking;
    a.className = `sidebar-period-link flex items-center gap-2.5 rounded-xl px-4 py-2 text-xs font-semibold transition-colors ${
      on
        ? 'text-blue-400 bg-blue-500/10'
        : 'text-zinc-400 hover:bg-zinc-700/40 hover:text-white'
    }`;
  });

  // Mobile bottom nav
  const mobileHomeLink = document.getElementById('mobileHomeLink');
  if (mobileHomeLink) {
    mobileHomeLink.className = `flex flex-col items-center gap-0.5 px-5 py-1 transition-colors ${!isPopuler ? 'text-blue-400' : 'text-zinc-500'}`;
  }
  const mobilePopulerLink = document.getElementById('mobilePopulerLink');
  if (mobilePopulerLink) {
    mobilePopulerLink.className = `flex flex-col items-center gap-0.5 px-5 py-1 transition-colors ${isPopuler ? 'text-blue-400' : 'text-zinc-500'}`;
  }
}

// ── Link builders ─────────────────────────────────────────────────────────────
function makeDesktopPeriodLink(p, active) {
  const a = document.createElement('a');
  a.href           = `/?ranking=${p.value}`;
  a.dataset.period = p.value;
  const on = active === p.value;
  a.className = `period-link shrink-0 flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-semibold transition-all ${
    on
      ? 'bg-blue-600/20 text-blue-400 ring-1 ring-blue-500/40'
      : 'text-zinc-400 hover:text-zinc-200 hover:bg-zinc-700/40'
  }`;
  a.innerHTML = `${ICONS[p.icon]}<span>${p.label}</span>`;
  return a;
}

function makeSidebarPeriodLink(p, active) {
  const a = document.createElement('a');
  a.href           = `/?ranking=${p.value}`;
  a.dataset.period = p.value;
  const on = active === p.value;
  a.className = `sidebar-period-link flex items-center gap-2.5 rounded-xl px-4 py-2 text-xs font-semibold transition-colors ${
    on
      ? 'text-blue-400 bg-blue-500/10'
      : 'text-zinc-400 hover:bg-zinc-700/40 hover:text-white'
  }`;
  a.innerHTML = `<span class="w-3.5 h-3.5 shrink-0 flex items-center justify-center">${ICONS[p.icon]}</span><span>${p.label}</span>`;
  return a;
}
