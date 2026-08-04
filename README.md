# X (Twitter) Video Tools

Website aggregator video Twitter (X) — backend Node.js/Express yang men-scrape `monsnode.com` dan menyajikannya lewat API internal, plus frontend Vanilla JS + Tailwind CSS yang di-serve oleh Express yang sama.

**Logo style:** Wordmark ala Pornhub — `X` (putih, bold, italic) + badge orange `#FF9000` bertuliskan `VideoTools` (hitam). Favicon: background gelap `#111111` + badge orange dengan inisial `VT`.

## 🏗️ Arsitektur

```
Browser → Express (port 5000 dev / PORT env prod)
              ├── /api/bh/*           → rate limit → scraper (axios → monsnode.com)
              ├── /api/bh/proxy-thumb → proxy thumbnail pbs.twimg.com
              ├── /api/bh/proxy-video → streaming proxy video.twimg.com (Range support)
              ├── /api/health         → health check
              ├── /api/config         → resolve public backend URL
              └── /*                  → static frontend (frontend/)
```

| Lapisan | Teknologi | Lokasi |
|---------|-----------|--------|
| Web server | Express.js | `backend/index.js` |
| Scraper & parser | Axios + Regex | `backend/scraper.js`, `backend/lib/` |
| In-memory cache | Map (TTL 5 menit, max 300 entry) | `backend/lib/cache.js` |
| Frontend | HTML + Tailwind CDN + Vanilla JS | `frontend/` |

## 📁 Struktur Proyek

```
├── backend/
│   ├── index.js              # Entry point Express
│   ├── scraper.js            # Homepage, ranking, search, detail, embed resolver
│   ├── lib/
│   │   ├── fetcher.js        # axios + cache wrapper, BASE_URL = monsnode.com
│   │   ├── parser.js         # parseVideoCards (.listn divs), hasMorePages
│   │   ├── cache.js          # In-memory TTL cache (5 menit, max 300 entry)
│   │   ├── helpers.js        # decodeHtml, parseDuration, formatRelativeDate
│   │   └── rateLimit.js      # In-memory rate limiter tanpa package eksternal
│   ├── routes/
│   │   ├── api.js            # GET /api/bh/videos, /ranking, /ranking-periods,
│   │   │                     #     /search, /video/:slug, /video/:slug/embed
│   │   ├── proxy.js          # GET /api/bh/proxy-thumb (proxy thumbnail pbs.twimg.com)
│   │   ├── video-proxy.js    # GET /api/bh/proxy-video (streaming proxy video.twimg.com)
│   │   └── misc.js           # GET /api/health, /api/config, SPA routes, catch-all 404
│   ├── package.json
│   └── .env.example
├── frontend/
│   ├── index.html            # Homepage: grid video, nav Terbaru/Populer, search, pagination
│   ├── detail.html           # Halaman detail: click-to-play player, related videos
│   ├── favicon.svg           # Favicon SVG (logo X, biru)
│   ├── config.js             # Runtime config (inject BACKEND_URL)
│   └── js/
│       ├── script.js         # Logic homepage (state, load, nav, pagination, search)
│       ├── detail.js         # Logic detail (player proxy-video, related videos)
│       └── lib/
│           ├── api.js        # fetch wrappers ke /api/bh/*
│           ├── cards.js      # buildCard, buildRelatedCard variants, skeleton
│           ├── nav.js        # loadAndRenderNav + updateActiveStates (Terbaru/Populer/period)
│           ├── pagination.js # Render tombol pagination dengan ellipsis
│           ├── utils.js      # escHtml, escAttr (XSS prevention)
│           └── icons.js      # SVG icon library monochrome (fill="currentColor")
├── install.sh                # Setup dependencies + firebase login
├── deploy.sh                 # Deploy frontend ke Firebase Hosting
├── firebase.json             # Firebase Hosting config + rewrites
└── .firebaserc               # Firebase project binding
```

## 🚀 Menjalankan (Development — Replit)

```bash
# Install dependencies backend
cd backend && npm install

# Jalankan server
node backend/index.js
# → http://localhost:5000
```

Workflow Replit: **Backend Server** (`node backend/index.js`).

Frontend diakses via Replit preview — Express men-serve `frontend/` sebagai static files.

## 🌐 API Endpoints

### Data Video (`/api/bh/`)

| Method | Path | Keterangan |
|--------|------|------------|
| GET | `/api/bh/videos?page=` | Homepage videos — terbaru (page 1–200) |
| GET | `/api/bh/ranking?period=24h\|3d\|7d&page=` | Ranking berdasarkan periode |
| GET | `/api/bh/ranking-periods` | Daftar periode [{value, label}] |
| GET | `/api/bh/search?q=&page=` | Search video (q wajib, kosong → empty) |
| GET | `/api/bh/video/:slug` | Detail video (username, thumbnail, videoUrl, tweetUrl, related) |
| GET | `/api/bh/video/:slug/embed` | Resolve embed URL saja (cached) |

### Utilitas

| Method | Path | Keterangan |
|--------|------|------------|
| GET | `/api/bh/proxy-thumb?url=` | Proxy thumbnail (bypass hotlink pbs.twimg.com) |
| GET | `/api/bh/proxy-video?url=` | Streaming proxy video.twimg.com (bypass 403, Range support) |
| GET | `/api/bh/vast-tag` | Proxy VAST 3.0 XML ad tag (Hilltopads, URL hardcoded server-side, no query param) |
| GET | `/api/health` | Health check |
| GET | `/api/config` | Resolve public backend URL |

### Error Responses

Semua endpoint mengembalikan JSON. List endpoints selalu include `videos: []` saat error:

| Kondisi | HTTP | Body |
|---------|------|------|
| Sumber return 5xx | 503 | `{ error: "Sumber sedang tidak tersedia (502)...", videos: [] }` |
| Timeout setelah retry | 504 | `{ error: "Sumber tidak merespons...", videos: [] }` |
| Sumber return 404 | 404 | `{ error: "Halaman tidak ditemukan di sumber.", videos: [] }` |
| Rate limit | 429 | `{ error: "Terlalu banyak permintaan..." }` + `Retry-After` |
| Endpoint tidak ada | 404 | `{ error: "Endpoint tidak ditemukan" }` |

## 🕷️ Scraping Logic

- **Sumber**: `https://monsnode.com` (Twitter video aggregator)
- **Fetch**: `axios.get` dengan User-Agent Chrome, cache otomatis per URL, timeout 30 detik
- **Retry**: 2x untuk timeout/network error; langsung fail untuk HTTP 5xx
- **Parse video cards**: `.listn` divs → tweet ID (`id="..."`), internal DB ID (`redirect.php?v=`), thumbnail (`pbs.twimg.com`), username (`.user span`)
- **Video URL**: `twjn.php?v={dbId}` → HTML berisi `atob('BASE64')` → decode dengan `Buffer.from(b64, 'base64').toString()` → pertama = MP4 URL, kedua = tweet URL
- **Pagination homepage**: page 1 = `/`, page N = `/?page=N-1`
- **Pagination ranking**: `/?ranking=1&period=24h` page N → `?page=N-1`
- **Pagination search**: `/search.php?search=Q&u=ja` page N → `&page=N-1`
- **Empty response guard**: response < 50 byte atau berisi "Data does not exist." → return `videos: [], totalPages: page`
- **Related videos**: parse ulang HTML dari `id="scroll"` section, max 12

### Monsnode URL Patterns

| Halaman | URL |
|---------|-----|
| Homepage | `/` |
| Ranking | `/?ranking=1&period=24h\|3d\|7d` |
| Search | `/search.php?search=Q&u=ja` |
| Detail | `/v{tweet_id}` |
| Video player | `/twjn.php?v={db_id}` |

## 🔐 Security

| Kontrol | Detail |
|---------|--------|
| `X-Powered-By` | Dihilangkan |
| `X-Content-Type-Options` | `nosniff` |
| `X-Frame-Options` | `SAMEORIGIN` |
| `Referrer-Policy` | `strict-origin-when-cross-origin` |
| Rate limit (API) | 100 req/menit/IP |
| Rate limit (proxy-thumb) | 120 req/menit/IP |
| SSRF proxy-thumb | Whitelist: `pbs.twimg.com`, `monsnode.com` |
| SSRF proxy-video | Whitelist: `video.twimg.com`, `pbs.twimg.com` |
| CORS | `*` — public read-only API |

## 📺 Video Playback

**Root cause:** `video.twimg.com` return **403 Forbidden** jika request datang dengan `Referer` dari domain asing.

**Fix:** Backend proxy `/api/bh/proxy-video?url=...`:
- Fetch video tanpa `Referer` header → Twitter return 200
- Forward `Range` header → browser bisa seeking (HTTP 206 partial content)
- Whitelist: hanya `video.twimg.com` dan `pbs.twimg.com`
- Frontend wrap semua video URL: `proxy-video?url=encodeURIComponent(rawUrl)`

## 🎨 Design System

- **Background**: `#1E1E1E` dark gray (`bg-[#1e1e1e]`)
- **Surface**: `zinc-800` / `zinc-700`
- **Border**: `zinc-700` / `zinc-600`
- **Aksen (CTA)**: `blue-600` / `blue-500` (tombol, active state)
- **Aksen Logo**: `#FF9000` orange badge (gaya Pornhub — "X" putih + badge orange "VideoTools")
- **Teks**: `zinc-50` → `zinc-400` (hierarchy)
- **Font**: Plus Jakarta Sans (Google Fonts)
- **CSS framework**: Tailwind CSS via `cdn.tailwindcss.com` (no build step)
- **Icon**: SVG inline monochrome (`js/lib/icons.js`)
- **Scrollbar custom**: `#1e1e1e` track, `#555555` thumb
- **Skeleton animation**: shimmer gradient (`#2a2a2a` → `#333333`)

## 📦 Dependencies Backend

```json
{
  "axios":              "HTTP client untuk scraping + proxy",
  "cors":               "CORS middleware",
  "dotenv":             ".env loader",
  "express":            "Web framework"
}
```

> Rate limiter dibuat sendiri di `lib/rateLimit.js` — tidak butuh `express-rate-limit`.

## ☁️ Deployment

### Backend (Replit)
Workflow `Backend Server`: `node backend/index.js`

### Frontend (Firebase Hosting)
```bash
bash deploy.sh
```
Script: inject `REPLIT_BACKEND_URL` ke `config.js` → `firebase deploy --only hosting` → restore config.

## 🔧 Troubleshooting

**Video tidak muncul** → Cek koneksi ke `monsnode.com`, lihat log backend.

**Video 403 saat diputar** → Pastikan frontend menggunakan URL proxy `/api/bh/proxy-video?url=...`, bukan direct URL `video.twimg.com`.

**Ranking 24h page=2 kosong** → Normal — monsnode hanya punya ~40 video untuk 24h ranking (satu halaman). API return `videos: [], totalPages: page`.

**Thumbnail 404** → Gunakan `/api/bh/proxy-thumb?url=...`. Hanya menerima host dari whitelist.

**`bash deploy.sh` error REPLIT_BACKEND_URL** → Pastikan `.replit` punya `REPLIT_BACKEND_URL` di `[userenv.shared]`.
