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
  ├── /robots.txt             → dynamic (seo.js) — auto-detect domain
  ├── /sitemap.xml            → dynamic sitemap-index (seo.js)
  ├── /sitemap-pages.xml      → static pages sitemap (seo.js)
  ├── /sitemap-videos.xml     → dynamic video sitemap ~60–90 video (seo.js)
  ├── /api/bh/videos          → scraper homepage monsnode.com
  ├── /api/bh/ranking         → scraper ranking (24h / 3d / 7d)
  ├── /api/bh/ranking-periods → daftar periode statis
  ├── /api/bh/search          → scraper search monsnode.com
  ├── /api/bh/video/:slug     → scraper detail + twjn.php (base64 decode video URL)
  ├── /api/bh/video/:slug/embed → resolve embed URL (cached)
  ├── /api/bh/proxy-thumb     → proxy thumbnail pbs.twimg.com (SSRF-whitelist)
  ├── /api/bh/proxy-video     → streaming proxy video.twimg.com (bypass 403, range support)
  ├── /api/bh/vast-tag        → proxy VAST 3.0 XML ad tag Hilltopads (URL hardcoded server-side)
  ├── /api/health             → health check
  ├── /api/config             → resolve public backend URL
  └── /*                      → static frontend/ (SPA fallback ke index.html / detail.html)
```

**Mount order di `backend/index.js` (penting):**
1. `seoRoutes` — SEBELUM `express.static` supaya override file placeholder di `frontend/`
2. `express.static('frontend/')` — serve semua static file
3. `apiRoutes`, `proxyRoutes`, `videoProxyRoutes`, `vastRoutes`
4. `miscRoutes` — SPA fallback + catch-all

### Backend (`backend/`)

| File | Fungsi |
|------|--------|
| `index.js` | Entry point, security headers, rate limiting, mount routes (seoRoutes sebelum express.static) |
| `scraper.js` | `scrapeHomepage`, `scrapeRanking`, `scrapeSearch`, `scrapeVideoDetail`, `fetchVideoUrl` (atob decode dari twjn.php), `resolveEmbedUrl`, `getRankingPeriods` |
| `lib/fetcher.js` | axios + cache wrapper, retry 2x pada timeout, fail-fast pada source 5xx, User-Agent Chrome |
| `lib/parser.js` | `parseVideoCards` (parse `.listn` divs — tweetId, dbId, thumbnail, username), `hasMorePages` |
| `lib/cache.js` | In-memory Map, TTL 5 menit, max 300 entry (FIFO eviction) |
| `lib/helpers.js` | `decodeHtml`, `parseDuration`, `formatRelativeDate` |
| `lib/rateLimit.js` | In-memory rate limiter tanpa package eksternal |
| `routes/api.js` | Semua endpoint `/api/bh/*` dengan error mapping (503/504/404/500) |
| `routes/proxy.js` | `/api/bh/proxy-thumb` — proxy thumbnail, SSRF-whitelist |
| `routes/video-proxy.js` | `/api/bh/proxy-video` — streaming proxy, forward Range header |
| `routes/vast.js` | `/api/bh/vast-tag` — VAST 3.0 XML, URL hardcoded server-side |
| `routes/seo.js` | `/robots.txt`, `/sitemap.xml`, `/sitemap-pages.xml`, `/sitemap-videos.xml` — semua dinamis, URL auto-detect dari `REPLIT_DOMAINS` / `SITE_URL` / request host |
| `routes/misc.js` | `/api/health`, `/api/config`, SPA fallback, catch-all 404 |

### Frontend (`frontend/`)

| File | Fungsi |
|------|--------|
| `index.html` | Homepage: GTM+GA4, full OG/Twitter meta, JSON-LD WebSite+SearchAction, manifest, grid video, nav, search |
| `detail.html` | Detail: GTM+GA4, OG/Twitter meta (diupdate JS), JSON-LD VideoObject (diisi JS), player overlay, HLS/MP4, related |
| `config.js` | Runtime config: set `BACKEND_URL` (relative di Replit, absolute di Firebase) |
| `manifest.json` | PWA Web App Manifest (name, theme_color #1e1e1e, lang: id) |
| `og-image.jpg` | OG image 1220×1688px — dipakai `og:image` dan `twitter:image` di kedua halaman |
| `robots.txt` | Placeholder dengan `__SITE_URL__` — diganti deploy.sh saat deploy Firebase |
| `sitemap.xml` | Placeholder sitemap-index dengan `__SITE_URL__` + `__LASTMOD__` |
| `sitemap-pages.xml` | Placeholder static pages sitemap |
| `favicon.svg` | Favicon SVG |
| `caa9d6b2c36e03387253.txt` | Verifikasi kepemilikan Hilltopads — JANGAN DIHAPUS |
| `js/script.js` | Logic homepage: state, fetch, render, pagination, search |
| `js/detail.js` | Logic detail: update OG/Twitter/JSON-LD setelah data load, player, related videos |
| `js/lib/api.js` | fetch wrappers → `/api/bh/*` |
| `js/lib/cards.js` | `buildCard`, `buildRelatedCardList`, `buildRelatedCardGrid`, skeleton |
| `js/lib/nav.js` | Period nav tabs desktop + sidebar |
| `js/lib/pagination.js` | Tombol halaman dengan ellipsis |
| `js/lib/utils.js` | `escHtml`, `escAttr` |
| `js/lib/icons.js` | SVG icon inline collection |
| `js/lib/vast.js` | Custom VAST 3.0 parser + pre-roll player |

## SEO

### Struktur Sitemap

| File/Route | Tipe | Isi |
|------------|------|-----|
| `/sitemap.xml` | Dynamic (backend) / Placeholder (Firebase) | Sitemap index → pages + videos |
| `/sitemap-pages.xml` | Dynamic (backend) / Placeholder (Firebase) | Homepage + 3 ranking period URLs |
| `/sitemap-videos.xml` | Dynamic (backend only) | ~60–90 video dari scrape 3 halaman homepage, format Google Video Sitemap (`xmlns:video`) |

**Catatan Firebase:** `sitemap-videos.xml` hanya ada di Replit backend (dinamis). Untuk Firebase, sitemap index tetap menunjuk ke Replit backend URL untuk `/sitemap-videos.xml` — ini valid dan sudah di-submit ke Google Search Console.

### Meta Tags (kedua halaman)

- Open Graph: `og:type`, `og:title`, `og:description`, `og:url`, `og:image` (`/og-image.jpg`), `og:locale` (`id_ID`)
- Twitter Card: `summary_large_image`, title, description, image
- `<link rel="canonical">` — diupdate JS ke URL aktual
- `hreflang="id"` + `hreflang="x-default"`
- `<meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1">`
- `<meta name="google-site-verification" content="nrRcTHPqVpXu-JtbC2A-cz-mm6FgS6yfJ_XLnFBft8Y">`

### JSON-LD

| Halaman | Schema |
|---------|--------|
| `index.html` | `WebSite` + `SearchAction` (potentialAction → `/?q={search_term_string}`) — diinject inline script saat load |
| `detail.html` | `VideoObject` (name, description, thumbnailUrl, contentUrl, author, publisher) — diinject `detail.js` setelah data load |

### Google Search Console

- Domain property: `x-pornhub.web.app` (URL prefix, verified via meta tag)
- Verification code: `nrRcTHPqVpXu-JtbC2A-cz-mm6FgS6yfJ_XLnFBft8Y`
- Sitemap submitted: `https://x-pornhub.web.app/sitemap.xml`

## Analytics

| Tool | ID | Lokasi |
|------|----|--------|
| Google Tag Manager | `GTM-PSC8VBGN` | Script di `<head>` (atas sekali) + noscript tepat setelah `<body>` di kedua HTML |
| Google Analytics 4 | `G-MLDNS3GDJH` | gtag.js script di `<head>`, tepat setelah GTM di kedua HTML |

**Catatan:** GTM dan GA4 dipasang di kedua `index.html` dan `detail.html`. GTM di-mount sebagai script pertama di `<head>` sesuai best practice.

## Nav Structure

| Tampilan | Elemen | Behaviour |
|----------|--------|-----------|
| Desktop | `Terbaru` + `Populer` tab di header | Populer aktif → period sub-nav muncul di bawah |
| Mobile sidebar | `Terbaru` + `Populer` + period sub-items | Hidden jika Populer tidak aktif |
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
| Sumber return 5xx | `SOURCE_5xx` | 503 |
| Timeout | `SOURCE_TIMEOUT` | 504 |
| Sumber return 404 | `SOURCE_404` | 404 |
| Response pendek / "Data does not exist." | `isEmptyResponse` guard | `videos: [], totalPages: page` |
| Error lain | — | 500 |
| Rate limit | — | 429 + `Retry-After` |

## Design System

- **Background**: `#1E1E1E` (`bg-[#1e1e1e]`)
- **Surface**: `zinc-800` / `zinc-700`
- **Border**: `zinc-700` / `zinc-600`
- **Aksen (CTA)**: `blue-600` / `blue-500`
- **Aksen Logo**: `#FF9000` orange
- **Teks**: `zinc-50` → `zinc-400`
- **Font**: Plus Jakarta Sans (Google Fonts)
- **CSS**: Tailwind CSS via CDN
- **Icon**: SVG inline monochrome (`frontend/js/lib/icons.js`)

## Routing

```
/                   → index.html
/video/:slug        → detail.html (slug = tweet ID numerik)
/?ranking=24h|3d|7d → index.html (Populer)
/?q=keyword         → index.html (Search)
/robots.txt         → dynamic (backend seo.js)
/sitemap.xml        → dynamic sitemap-index (backend seo.js)
/sitemap-pages.xml  → dynamic pages sitemap (backend seo.js)
/sitemap-videos.xml → dynamic video sitemap (backend seo.js)
/api/*              → JSON 404 jika tidak ditemukan
/*                  → index.html (SPA fallback)
```

## Monetization (Hilltopads)

Semua script di bawah adalah **iklan pihak ketiga yang disengaja** — jangan dihapus saat audit cleanup.

| Zona | Tipe | Domain script | Lokasi penempatan |
|------|------|----------------|--------------------|
| Popunder | JS script + anti-AdBlock | `new-split.com` | Sebelum `</body>` di `index.html` dan `detail.html` |
| Banner 300x250 | JS script | `grounded-opposite.com` (path `bAX...`) | `index.html`: sebelum pagination. `detail.html`: sebelum "Mobile Related" |
| Video Slider | JS script | `grounded-opposite.com` (path `bDX...`) | Sebelum `</body>` di kedua HTML |
| VAST 3.0 pre-roll | Video ad tag (custom player) | `organic-package.com` (URL hardcoded di `backend/routes/vast.js`) | Diputar via `js/lib/vast.js` di `detail.html`, dipicu klik overlay play |

- `frontend/caa9d6b2c36e03387253.txt` → verifikasi kepemilikan Hilltopads — **JANGAN DIHAPUS**
- `<meta name="referrer" content="no-referrer-when-downgrade">` di kedua HTML → syarat bonus revenue Hilltopads

## Deployment

### Replit (dev/preview)
Workflow `Backend Server` menjalankan `node backend/index.js`. Frontend ter-serve otomatis sebagai static dari Express.

### Firebase + Replit (production)
1. Backend tetap di Replit (deploy sebagai Replit App)
2. Frontend di-deploy ke Firebase Hosting via `deploy.sh`
3. `deploy.sh` melakukan (dalam urutan):
   - Resolve `REPLIT_BACKEND_URL` (env → `.replit` → `config.js`)
   - Resolve `SITE_URL` (env → auto-detect dari `.firebaserc`, default `https://x-pornhub.web.app`)
   - Backup + patch `config.js` (replace `__REPLIT_BACKEND_URL__`)
   - Backup + patch `frontend/robots.txt`, `frontend/sitemap.xml`, `frontend/sitemap-pages.xml` (replace `__SITE_URL__` + `__LASTMOD__`)
   - Deploy ke Firebase Hosting
   - Restore semua file ke placeholder (via `trap EXIT`)
4. Firebase `rewrites`: `/video/**` → `detail.html`, semua lain → `index.html`

**Catatan:** `sitemap-videos.xml` tidak di-generate statis untuk Firebase — hanya ada di Replit backend (dinamis). Sudah di-submit ke GSC dan diterima.
