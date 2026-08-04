# Backend — X (Twitter) Video Tools

Node.js + Express server yang men-scrape `monsnode.com` (Twitter video aggregator) dan menyajikannya sebagai API internal. Frontend di-serve sebagai static files dari `../frontend/`.

## Menjalankan

```bash
npm install
npm start        # node index.js
```

Server berjalan di `http://localhost:5000` (atau sesuai `PORT` env var).

## Struktur

```
backend/
├── index.js              # Express app, security headers, rate limiting, route mounting
├── scraper.js            # Core scraper: homepage, ranking, search, detail, embed resolver
├── lib/
│   ├── fetcher.js        # axios wrapper + in-memory cache + retry logic
│   ├── parser.js         # parseVideoCards (.listn divs), hasMorePages
│   ├── cache.js          # Map-based TTL cache (5 menit, max 300 entry, FIFO eviction)
│   ├── helpers.js        # decodeHtml, parseDuration, formatRelativeDate
│   └── rateLimit.js      # In-memory rate limiter (tanpa package eksternal)
└── routes/
    ├── api.js            # /api/bh/* — semua endpoint data video + error mapping
    ├── proxy.js          # /api/bh/proxy-thumb — proxy thumbnail (SSRF whitelist)
    ├── video-proxy.js    # /api/bh/proxy-video — streaming proxy video.twimg.com
    ├── vast.js           # /api/bh/vast-tag — proxy VAST 3.0 ad tag (Hilltopads, URL hardcoded server-side)
    └── misc.js           # /api/health, /api/config, SPA fallback, catch-all 404
```

## API Endpoints

### Data Video (`/api/bh/`)

```
GET /api/bh/videos?page=1              # Homepage terbaru (page 1–200)
GET /api/bh/ranking?period=24h&page=1  # Ranking 24h (juga: 3d, 7d)
GET /api/bh/ranking-periods            # [{value:"24h",label:"24 Jam"}, ...]
GET /api/bh/search?q=keyword&page=1   # Search (q wajib, kosong → empty)
GET /api/bh/video/:slug                # Detail video + videoUrl + related
GET /api/bh/video/:slug/embed          # Resolve embed URL saja (cached)
```

### Utilitas

```
GET /api/bh/proxy-thumb?url=<url>  # Proxy thumbnail pbs.twimg.com (bypass hotlink)
GET /api/bh/proxy-video?url=<url>  # Streaming proxy video.twimg.com (bypass 403, Range)
GET /api/bh/vast-tag                # Proxy VAST 3.0 XML ad tag Hilltopads (URL hardcoded server-side, no query param — SSRF-safe)
GET /api/health                    # Health check → { status: "ok" }
GET /api/config                    # Resolve public backend URL
```

### Error Responses

Semua endpoint mengembalikan JSON. List endpoints selalu include `videos: []` saat error:

| Kondisi | HTTP | Body |
|---------|------|------|
| Sumber return 5xx | 503 | `{ error: "Sumber sedang tidak tersedia (502). Coba lagi nanti.", videos: [] }` |
| Timeout setelah retry | 504 | `{ error: "Sumber tidak merespons. Coba lagi beberapa saat.", videos: [] }` |
| Sumber return 404 | 404 | `{ error: "Halaman tidak ditemukan di sumber.", videos: [] }` |
| Rate limit | 429 | `{ error: "Terlalu banyak permintaan..." }` + `Retry-After` |
| Endpoint tidak ada | 404 | `{ error: "Endpoint tidak ditemukan" }` |

## Scraping Logic

### Sumber: `https://monsnode.com`

| Data | Cara Ambil |
|------|-----------|
| Video cards | `.listn` divs — `id="TWEET_ID"`, `redirect.php?v=DB_ID`, `img src` (thumbnail), `.user span` (username) |
| Video URL (MP4) | `GET /twjn.php?v={dbId}` → HTML dengan `atob('BASE64')` → decode → index 0 = video URL, index 1 = tweet URL |
| Related videos | Re-parse HTML dari `id="scroll"` section, max 12 cards |
| Pagination homepage | page 1 = `/`, page N = `/?page=N-1` |
| Pagination ranking | `/?ranking=1&period=24h`, page N = `&page=N-1` |
| Pagination search | `/search.php?search=Q&u=ja`, page N = `&page=N-1` |
| More pages? | `hasMorePages()` cek `href="?page="` atau `More</a>` di HTML |

### Empty Response Guard

Monsnode kadang return 21 bytes `"Data does not exist."` untuk halaman yang tidak ada datanya (misal: 24h ranking page 2). Guard `isEmptyResponse(html)` mendeteksi ini dan return `{ videos: [], totalPages: page }` tanpa error.

### `buildTotalPages(html, page, videoCount)`

- Jika `videoCount === 0` → return `page` (tidak ada halaman berikutnya)
- Jika `hasMorePages(html)` → return `page + 5` (estimasi konservatif)
- Jika tidak → return `page`

## Video Proxy (`routes/video-proxy.js`)

**Root cause:** `video.twimg.com` return 403 jika request ada `Referer` dari domain asing.

**Fix:**
- Backend fetch video tanpa `Referer` header → Twitter return 200
- Forward `Range` header dari browser ke upstream → support HTTP 206 (seeking, mobile)
- Whitelist ketat: hanya `video.twimg.com` dan `pbs.twimg.com`
- Stream langsung ke browser (bukan buffer dulu di memory)

## Caching

- **Jenis**: In-memory (Map), per proses Node.js
- **TTL**: 5 menit
- **Max**: 300 entry (FIFO eviction — hapus entry terlama saat penuh)
- **Key per URL**: HTML halaman monsnode.com
- **Key embed**: `embed_<slug>` — cache embed URL setelah resolve dari twjn.php
- **Key twjn**: `twjn_<dbId>` — cache video URL per DB ID

## Security

| Kontrol | Detail |
|---------|--------|
| `X-Powered-By` | Dihilangkan |
| `X-Content-Type-Options` | `nosniff` |
| `X-Frame-Options` | `SAMEORIGIN` |
| `Referrer-Policy` | `strict-origin-when-cross-origin` |
| Rate limit (API) | 100 req/menit/IP, return 429 + `Retry-After` |
| Rate limit (proxy-thumb) | 120 req/menit/IP |
| SSRF proxy-thumb | Whitelist: `pbs.twimg.com`, `monsnode.com` |
| SSRF proxy-video | Whitelist: `video.twimg.com`, `pbs.twimg.com` |
| CORS | `*` — public read-only API |

## Rate Limiting (`lib/rateLimit.js`)

Diimplementasikan tanpa package eksternal:
- Per-IP, per-window (in-memory Map)
- Cleanup otomatis setiap window untuk cegah memory leak
- Support `X-Forwarded-For` header (Replit proxy)

## Environment Variables

| Variable | Default | Keterangan |
|----------|---------|------------|
| `PORT` | `5000` | Port server |
| `REPLIT_DOMAINS` | — | Diset otomatis Replit, dipakai `/api/config` |
| `REPLIT_URL` | — | Override URL di `/api/config` |
| `SESSION_SECRET` | — | Secret (ada di Replit Secrets, tidak dipakai aktif saat ini) |

## Dependencies

```json
{
  "axios":   "HTTP client untuk scraping + video/thumb proxy",
  "cors":    "CORS middleware",
  "dotenv":  ".env loader",
  "express": "Web framework"
}
```

> Rate limiter, cache, dan parser dibuat sendiri — tidak butuh package tambahan.
