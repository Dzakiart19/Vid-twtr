# Frontend — X (Twitter) Video Tools

Static frontend yang di-serve langsung oleh Express backend. Tidak ada build step — semua berjalan di browser dengan Tailwind CSS dari CDN.

## Struktur

```
frontend/
├── index.html            # Homepage: grid video, nav Terbaru/Populer, period sub-nav,
│                         #           sidebar mobile, mobile bottom nav, search bar
├── detail.html           # Halaman detail: click-to-play player, related videos
├── favicon.svg           # Favicon SVG (logo X/Twitter, biru)
├── config.js             # Runtime config: set window.BACKEND_URL
├── sw-check-permissions-d17db.js  # File lama (tidak dipakai aktif)
└── js/
    ├── script.js         # Logic homepage (state, fetch, render, nav, pagination, search)
    ├── detail.js         # Logic detail (player via proxy-video, related, search)
    └── lib/
        ├── api.js        # fetch wrappers → /api/bh/* (relative URL, baca error body)
        ├── cards.js      # buildCard, buildRelatedCardList, buildRelatedCardGrid, skeleton
        ├── nav.js        # loadAndRenderNav + updateActiveStates (Terbaru/Populer/period tabs)
        ├── pagination.js # Render tombol halaman dengan ellipsis
        ├── utils.js      # escHtml, escAttr (XSS-safe rendering)
        └── icons.js      # SVG icon library monochrome (fill="currentColor")
```

## Halaman

### `index.html` + `script.js`

- Grid video responsif: 2 → 3 → 4 → 5 → 6 kolom
- **Nav Terbaru/Populer** (desktop) + period sub-nav (24 Jam / 3 Hari / 1 Minggu) muncul saat Populer aktif
- **Sidebar mobile**: Terbaru + Populer + period sub-items (collapse/expand)
- **Mobile bottom nav**: Home + Populer
- Search via URL param `?q=keyword`
- Ranking via URL param `?ranking=24h|3d|7d`
- Pagination dengan `history.pushState` (no full reload, SPA)
- Skeleton loading + empty state + error state dengan tombol **Coba Lagi** (`window.loadVideos`)

### `detail.html` + `detail.js`

- Slug dibaca dari URL `/video/:slug` (slug = tweet ID numerik)
- **Player**: klik overlay → resolve video URL via `proxy-video` backend:
  - `.mp4` / `.m3u8` → native `<video>` (atau HLS.js untuk m3u8)
  - Tidak ada URL → fallback ke tombol "Tonton di Sumber" (link monsnode.com)
- **Tombol "Lihat di X"** — disembunyikan (pengguna stay di website)
- Related videos: sidebar desktop (list) + grid 2 kolom mobile (max 8)
- Error state dengan tombol **Coba Lagi** (`window.loadDetail`) dan **Kembali ke Home**

## Nav (`js/lib/nav.js`)

### `loadAndRenderNav(currentRanking)`
- Render desktop period tabs ke `#desktopPeriodNav`
- Show/hide `#periodSubNav` (muncul hanya saat Populer aktif)
- Render sidebar period sub-items ke `#sidebarPeriodNav`
- Show/hide `#sidebarPeriodNav`

### `updateActiveStates(currentRanking)`
- Set class aktif/inaktif untuk: `#homeLink`, `#populerLink`, `.period-link`
- Set class aktif/inaktif untuk sidebar: `#sidebarHomeLink`, `#sidebarPopulerLink`, `.sidebar-period-link`
- Set class aktif/inaktif untuk mobile bottom nav: `#mobileHomeLink`, `#mobilePopulerLink`

### HTML anchor IDs yang dibutuhkan

| ID | Lokasi | Fungsi |
|----|--------|--------|
| `homeLink` | Desktop nav | Tab Terbaru |
| `populerLink` | Desktop nav | Tab Populer |
| `periodSubNav` | Header | Row period sub-nav |
| `desktopPeriodNav` | Header | Container period tabs |
| `sidebarHomeLink` | Sidebar mobile | Item Terbaru |
| `sidebarPopulerLink` | Sidebar mobile | Item Populer |
| `sidebarPeriodNav` | Sidebar mobile | Container period sub-items |
| `mobileHomeLink` | Bottom nav | Tab Home |
| `mobilePopulerLink` | Bottom nav | Tab Populer |

## Video Playback

Frontend **tidak** memanggil `video.twimg.com` langsung (akan 403). Semua URL video dibungkus proxy:

```javascript
function toProxyUrl(rawUrl) {
  const base = (window.BACKEND_URL || '') + '/api/bh/proxy-video';
  return `${base}?url=${encodeURIComponent(rawUrl)}`;
}
```

Browser kemudian:
1. Kirim `Range: bytes=0-N` untuk seeking → backend forward ke twimg → return 206 Partial Content

## API Calls

`api.js` menggunakan relative URL — tidak ada hardcode domain:

```javascript
const BASE = (window.BACKEND_URL || '') + '/api/bh';
fetch(`${BASE}/videos?page=1`)
fetch(`${BASE}/ranking?period=24h`)
fetch(`${BASE}/search?q=keyword`)
fetch(`${BASE}/video/${slug}`)
```

Error dari backend dibaca dari body JSON: `{ error: "..." }` → tampil sebagai pesan user-friendly.

## Routing

```
/                     → index.html (Terbaru)
/?ranking=24h         → index.html (Populer 24 Jam)
/?ranking=3d          → index.html (Populer 3 Hari)
/?ranking=7d          → index.html (Populer 1 Minggu)
/?q=keyword           → index.html (Search)
/video/:slug          → detail.html
/*                    → index.html (SPA fallback)
```

## `config.js`

```javascript
// Di Replit dev/preview (*.replit.dev, localhost)
window.BACKEND_URL = ''          // → pakai relative URL /api/bh/*

// Di Firebase production
window.BACKEND_URL = 'https://xxx.replit.app'  // di-inject deploy.sh
```

## Design System

- **Background**: `#1E1E1E` dark gray (`bg-[#1e1e1e]`)
- **Surface**: `zinc-800` / `zinc-700`
- **Border**: `zinc-700` / `zinc-600`
- **Aksen (CTA)**: `blue-600` / `blue-500` (tombol, active state)
- **Aksen Logo**: `#FF9000` orange — badge "VideoTools" pada wordmark (gaya Pornhub)
- **Teks**: `zinc-50` → `zinc-400` (hierarchy)
- **Font**: Plus Jakarta Sans (Google Fonts)
- **CSS framework**: Tailwind CDN (`cdn.tailwindcss.com`) — no build step
- **Icon**: SVG inline monochrome, `js/lib/icons.js`
- **Scrollbar**: `#1e1e1e` track, `#555555` thumb
- **Skeleton**: shimmer gradient `#2a2a2a` → `#333333`
- **Card hover**: `transform: scale(1.06)` pada thumbnail
