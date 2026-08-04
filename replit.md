# X (Twitter) Video Tools

## Overview

Website video aggregator Twitter (X) yang men-scrape `monsnode.com` dan menyajikannya lewat API internal + frontend terintegrasi. Nama tampilan: **X** [VideoTools] (style ala Pornhub — white bold italic "X" + orange badge "VideoTools"). Backend Node.js/Express berjalan di port 5000, men-serve sekaligus API scraper dan static frontend (HTML + Tailwind CDN + Vanilla JS). Tidak ada database, tidak ada build step.

## User Preferences

- Komunikasi: Bahasa Indonesia, santai dan langsung ke poin.
- Arsitektur: monolitik — satu server Express untuk API dan static files.
- Tidak pakai bundler (Vite/Webpack), tidak pakai framework frontend (React/Vue).
- Minimal external dependency — rate limiter dibuat sendiri tanpa package tambahan.

## System Architecture

```
Browser → Express :5000 (dev) / :PORT (prod)
  ├── /api/bh/videos          → scraper homepage monsnode.com
  ├── /api/bh/ranking         → scraper ranking (24h / 3d / 7d)
  ├── /api/bh/ranking-periods → daftar periode statis
  ├── /api/bh/search          → scraper search monsnode.com
  ├── /api/bh/video/:slug     → scraper detail + twjn.php (base64 decode video URL)
  ├── /api/bh/video/:slug/embed → resolve embed URL (cached)
  ├── /api/bh/proxy-thumb     → proxy thumbnail pbs.twimg.com (SSRF-whitelist)
  ├── /api/bh/proxy-video     → streaming proxy video.twimg.com (bypass 403, range support)
  ├── /api/health             → health check
  ├── /api/config             → resolve public backend URL
  └── /*                      → static frontend/ (SPA fallback ke index.html / detail.html)
```

### Backend (`backend/`)

| File | Fungsi |
|------|--------|
| `index.js` | Entry point, security headers, rate limiting, mount routes |
| `scraper.js` | `scrapeHomepage`, `scrapeRanking`, `scrapeSearch`, `scrapeVideoDetail`, `fetchVideoUrl` (atob decode dari twjn.php), `resolveEmbedUrl`, `getRankingPeriods`. Guard `isEmptyResponse()` untuk handle "Data does not exist." dari monsnode |
| `lib/fetcher.js` | axios + cache wrapper, retry 2x pada timeout, fail-fast pada source 5xx, User-Agent Chrome |
| `lib/parser.js` | `parseVideoCards` (parse `.listn` divs — tweetId, dbId, thumbnail, username), `hasMorePages` |
| `lib/cache.js` | In-memory Map, TTL 5 menit, max 300 entry (FIFO eviction) |
| `lib/helpers.js` | `decodeHtml`, `parseDuration`, `formatRelativeDate` |
| `lib/categories.js` | File lama — tidak dipakai (monsnode tidak punya kategori) |
| `lib/rateLimit.js` | In-memory rate limiter tanpa package eksternal |
| `routes/api.js` | Semua endpoint `/api/bh/*` dengan error mapping (503/504/404/500) |
| `routes/proxy.js` | `/api/bh/proxy-thumb` — proxy thumbnail pbs.twimg.com, SSRF-whitelist |
| `routes/video-proxy.js` | `/api/bh/proxy-video` — streaming proxy video.twimg.com, forward Range header untuk seeking |
| `routes/misc.js` | `/api/health`, `/api/config`, SPA fallback, catch-all 404 |

### Frontend (`frontend/`)

| File | Fungsi |
|------|--------|
| `index.html` | Homepage: grid video, nav Terbaru/Populer, period sub-nav, sidebar mobile, mobile bottom nav, search bar |
| `detail.html` | Detail: player overlay (click-to-play), HLS/MP4 player via proxy-video, related videos |
| `config.js` | Runtime config: set `BACKEND_URL` (relative di Replit, absolute di Firebase) |
| `favicon.svg` | Favicon SVG (logo X/Twitter, biru) |
| `sw-check-permissions-d17db.js` | File lama (ProPush) — tidak dipakai aktif |
| `js/script.js` | Logic homepage: state (currentPage, currentRanking, currentSearch), fetch, render, pagination, search, sidebar |
| `js/detail.js` | Logic detail: player via proxy-video, related videos, search |
| `js/lib/api.js` | fetch wrappers → `/api/bh/*`, baca body error dari backend |
| `js/lib/cards.js` | `buildCard`, `buildRelatedCardList`, `buildRelatedCardGrid`, skeleton loader |
| `js/lib/nav.js` | `loadAndRenderNav` (desktop period tabs + sidebar period sub-items), `updateActiveStates` |
| `js/lib/pagination.js` | Tombol halaman dengan ellipsis |
| `js/lib/utils.js` | `escHtml`, `escAttr` (XSS-safe rendering) |
| `js/lib/icons.js` | Koleksi SVG icon inline (monochrome, fill="currentColor") |

## Nav Structure

| Tampilan | Elemen | Behaviour |
|----------|--------|-----------|
| Desktop | `Terbaru` + `Populer` tab di header | Populer aktif → period sub-nav (24 Jam / 3 Hari / 1 Minggu) muncul di bawah |
| Mobile sidebar | `Terbaru` + `Populer` + period sub-items (hidden jika Populer tidak aktif) | |
| Mobile bottom nav | `Home` + `Populer` | |

## Security

| Header / Kontrol | Nilai |
|---|---|
| `X-Powered-By` | Dihilangkan |
| `X-Content-Type-Options` | `nosniff` |
| `X-Frame-Options` | `SAMEORIGIN` |
| `Referrer-Policy` | `strict-origin-when-cross-origin` |
| CORS | `*` (public read-only API) |
| SSRF proxy-thumb | Whitelist: `pbs.twimg.com`, `monsnode.com` |
| SSRF proxy-video | Whitelist: `video.twimg.com`, `pbs.twimg.com` |
| Rate limit API | 100 req/menit/IP |
| Rate limit proxy-thumb | 120 req/menit/IP |

## Error Handling

| Kondisi | Error | HTTP Response |
|---------|-------|---------------|
| Sumber return 5xx | `SOURCE_5xx` | 503 + pesan user-friendly |
| Timeout (after retry) | `SOURCE_TIMEOUT` | 504 + pesan user-friendly |
| Sumber return 404 | `SOURCE_404` | 404 |
| Response pendek / "Data does not exist." | `isEmptyResponse` guard | `videos: [], totalPages: page` |
| Error lain | — | 500 |
| Rate limit | — | 429 + `Retry-After` header |

## Design System

- **Background**: `#1E1E1E` (dark gray — `bg-[#1e1e1e]`)
- **Surface**: `zinc-800` / `zinc-700`
- **Border**: `zinc-700` / `zinc-600`
- **Aksen (CTA)**: `blue-600` / `blue-500` (tombol, active state)
- **Aksen Logo**: `#FF9000` orange (badge "VideoTools" pada logo — gaya Pornhub)
- **Teks**: `zinc-50` → `zinc-400` (hierarchy)
- **Font**: Plus Jakarta Sans (Google Fonts)
- **CSS**: Tailwind CSS via CDN (tanpa build step)
- **Icon**: SVG inline monochrome (`frontend/js/lib/icons.js`)

## Routing

```
/                 → index.html (Terbaru, ?ranking=24h|3d|7d, ?q=keyword)
/video/:slug      → detail.html (slug = tweet ID numerik)
/?ranking=24h     → index.html (Populer 24 Jam)
/?ranking=3d      → index.html (Populer 3 Hari)
/?ranking=7d      → index.html (Populer 1 Minggu)
/?q=keyword       → index.html (Search)
/api/*            → JSON 404 jika tidak ditemukan
/*                → index.html (SPA fallback)
```

## Deployment

### Replit (dev/preview)
Workflow `Backend Server` menjalankan `node backend/index.js`. Frontend ter-serve otomatis sebagai static dari Express.

### Firebase + Replit (production)
1. Backend tetap di Replit (deploy sebagai Replit App)
2. Frontend di-deploy ke Firebase Hosting via `deploy.sh`
3. `deploy.sh` meng-inject `REPLIT_BACKEND_URL` ke `config.js` sebelum deploy
4. Firebase `rewrites` mengarahkan semua URL ke `index.html` / `detail.html`
