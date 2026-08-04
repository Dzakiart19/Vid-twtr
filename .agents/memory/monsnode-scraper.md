---
name: Monsnode scraper
description: Arsitektur lengkap scraper monsnode.com (Twitter video aggregator) — sumber, parsing, video URL, pagination, proxy, dan edge cases.
---

## Sumber

`https://monsnode.com` — Twitter video aggregator. Tidak punya kategori, hanya ranking berdasarkan periode waktu.

## Struktur Data — Video Cards (`.listn` divs)

- `id="TWEET_ID"` (10–20 digit) → slug video
- `redirect.php?v=DB_ID` → internal DB ID (untuk fetch video URL)
- `<img src>` → thumbnail dari `pbs.twimg.com`
- `.user span` → username

## Pagination

| Halaman | Page 1 | Page N |
|---------|--------|--------|
| Homepage | `/` | `/?page=N-1` |
| Ranking | `/?ranking=1&period=24h` | `&page=N-1` |
| Search | `/search.php?search=Q&u=ja` | `&page=N-1` |

`hasMorePages(html)` deteksi via `href="?page="` atau `More</a>` di HTML.

## Video URL (twjn.php)

- `GET /twjn.php?v={dbId}` → HTML berisi `atob('BASE64')` calls
- Index 0 = MP4/video URL (di `video.twimg.com`)
- Index 1 = tweet URL (di `x.com`)
- Decode: `Buffer.from(b64, 'base64').toString('utf-8')`

## API Endpoints Backend

| Endpoint | Source URL |
|----------|-----------|
| `GET /api/bh/videos?page=` | `monsnode.com/` |
| `GET /api/bh/ranking?period=&page=` | `monsnode.com/?ranking=1&period=X` |
| `GET /api/bh/ranking-periods` | Statis (tidak hit monsnode) |
| `GET /api/bh/search?q=&page=` | `monsnode.com/search.php?search=Q&u=ja` |
| `GET /api/bh/video/:slug` | `monsnode.com/v{slug}` + `twjn.php` |
| `GET /api/bh/proxy-thumb` | Whitelist: `pbs.twimg.com`, `monsnode.com` |
| `GET /api/bh/proxy-video` | Whitelist: `video.twimg.com`, `pbs.twimg.com` |

## Video Proxy — Critical Fix

**Problem:** `video.twimg.com` return **403 Forbidden** jika request ada `Referer` dari domain asing.

**Fix:** `backend/routes/video-proxy.js`
- Fetch video tanpa `Referer` header → Twitter return 200
- Forward `Range` header → HTTP 206 Partial Content untuk seeking
- Frontend wrap semua video URL: `/api/bh/proxy-video?url=encodeURIComponent(rawUrl)`

**Why:** Twitter verifikasi Referer header. Tanpa Referer = 200 OK dengan `Access-Control-Allow-Origin: *`.

## Empty Response Guard — Edge Case

**Problem:** Monsnode return `"Data does not exist."` (21 bytes) untuk halaman tanpa data — contoh: 24h ranking page 2 (hanya ~40 video, 1 halaman saja).

**Fix:** `isEmptyResponse(html)` di `scraper.js`:
```js
function isEmptyResponse(html) {
  return !html || html.trim().length < 50 || html.includes('Data does not exist');
}
```
Return `{ videos: [], totalPages: page }` langsung tanpa error.

**Why:** `hasMorePages` bisa false positive — monsnode punya `href="?page=1"` link di ranking page 1, tapi saat di-fetch page-nya return kosong. Guard ini mencegah frontend menampilkan pagination palsu.

## `buildTotalPages(html, page, videoCount)`

- `videoCount === 0` → return `page` (tidak ada halaman berikutnya)
- `hasMorePages(html)` true → return `page + 5` (estimasi)
- Else → return `page`

**Why:** Harus pass `videoCount` — jika 0 video ter-parse, jangan tambah estimasi halaman meski `hasMorePages` true (false positive dari elemen navigasi lain di HTML).

## Frontend Branding

- Nama: **X (Twitter) Video Tools**
- Logo style: wordmark ala Pornhub — `X` (putih, bold, italic) + badge `#FF9000` orange bertuliskan `VideoTools` (hitam). Favicon: `#111111` background + badge orange dengan inisial `VT`.
- Warna aksen CTA: biru (`blue-600` / `#3b82f6`)
- Warna aksen logo: oranye `#FF9000`
- Nav: **Terbaru** + **Populer** (sub-period: 24 Jam / 3 Hari / 1 Minggu)
- Mobile: sidebar + bottom nav dengan Populer button
- Tidak ada kategori, tidak ada iklan

## Ad iframe di Ranking HTML

Block 23 dari listing ranking 24h berisi `<iframe>` (iklan dari monsnode) tanpa `id` tweet atau `redirect.php`. Parser otomatis skip block yang tidak punya keduanya — tidak perlu fix khusus.
