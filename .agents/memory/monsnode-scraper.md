---
name: Monsnode scraper
description: Arsitektur scraper untuk monsnode.com (Twitter video aggregator) — menggantikan bokepcolmek.me
---

## Struktur Data monsnode.com

### Cards (`.listn` divs di HTML)
- `id="TWEET_ID"` → tweet ID = slug
- `redirect.php?v=DB_ID` → internal DB id (untuk fetch video URL)
- `img src` → thumbnail dari `pbs.twimg.com`
- `.user span` → username

### Pagination
- Page 1 = `/`
- Page 2 = `/?page=1`
- Page N = `/?page=N-1`
- Tidak ada total pages — deteksi via `hasMorePages()` cek "More" link di HTML

### Video URL
- `twjn.php?v={dbId}` → HTML berisi `atob('BASE64')` calls
- Pertama = video MP4 URL (di `video.twimg.com`)
- Kedua = tweet URL (di `x.com`)
- Decode dengan `Buffer.from(b64, 'base64').toString('utf-8')`

### URL Pattern
- Homepage: `/`
- Ranking: `/?ranking=1&period=24h|3d|7d`
- Search: `/search.php?search=Q&u=ja`
- Detail: `/v{tweet_id}`
- Video player: `/twjn.php?v={db_id}`

## API Endpoints Backend

| Endpoint | Source URL |
|----------|-----------|
| `GET /api/bh/videos?page=` | `monsnode.com/` |
| `GET /api/bh/ranking?period=&page=` | `monsnode.com/?ranking=1&period=X` |
| `GET /api/bh/search?q=&page=` | `monsnode.com/search.php?search=Q&u=ja` |
| `GET /api/bh/video/:slug` | `monsnode.com/v{slug}` + `twjn.php` |
| `GET /api/bh/proxy-thumb` | whitelist: `pbs.twimg.com` |

## Frontend Branding
- Nama: TweetVid
- Warna aksen: biru (#3b82f6) menggantikan merah
- Nav: Terbaru + 24 Jam + 3 Hari + 1 Minggu (ranking periods)
- Tidak ada categories
- Semua iklan dihapus (ProPush, rm358, JuicyAds)

**Why:** Monsnode tidak punya kategori, hanya ranking berdasarkan periode waktu.
**How to apply:** Gunakan `?ranking=24h|3d|7d` di URL untuk akses ranking.

## Video Playback — Critical Fix

**Problem:** `video.twimg.com` return **403 Forbidden** jika request datang dengan `Referer` dari domain asing (replit.dev, monsnode.com, dll).

**Root cause:** Twitter hotlink protection — hanya izinkan request tanpa Referer atau dari domain resmi.

**Fix:** Backend proxy di `/api/bh/proxy-video?url=...` (file: `backend/routes/video-proxy.js`)
- Fetch video tanpa `Referer` header → server twimg return 200
- Support `Range` requests untuk seeking
- Whitelist: hanya `video.twimg.com` dan `pbs.twimg.com`
- Frontend: wrap video URL dengan `proxy-video?url=encodeURIComponent(rawUrl)`

**Why:** `video.twimg.com` verifikasi Referer header dan 403 domain asing. Tanpa Referer = 200 OK dengan `Access-Control-Allow-Origin: *`.
