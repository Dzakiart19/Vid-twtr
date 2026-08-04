---
name: SEO & Analytics
description: Setup lengkap SEO (sitemap, robots, meta tags, JSON-LD) dan analytics (GTM, GA4, GSC) — termasuk aturan mount order dan deploy.sh patching.
---

## SEO Routes — backend/routes/seo.js

Dipasang **SEBELUM `express.static`** di `backend/index.js`. Ini kritis — kalau dibalik, `express.static` akan serve file placeholder (`__SITE_URL__`) dari `frontend/` di dev.

```js
app.use('/', seoRoutes);             // HARUS sebelum ini:
app.use(express.static('frontend/'));
```

Endpoints:
- `GET /robots.txt` — dynamic, auto-detect URL dari `REPLIT_DOMAINS` / `SITE_URL` env / request host
- `GET /sitemap.xml` — sitemap-index, menunjuk ke sitemap-pages.xml + sitemap-videos.xml
- `GET /sitemap-pages.xml` — 4 URL statis (/, /?ranking=24h, /?ranking=3d, /?ranking=7d)
- `GET /sitemap-videos.xml` — scrape 3 halaman homepage, format Google Video Sitemap (`xmlns:video`), ~60–90 video dengan `<video:thumbnail_loc>`, `<video:title>`, `<video:family_friendly>no</video:family_friendly>`

**Why:** `sitemap-videos.xml` tidak di-generate sebagai file statis karena kontennya berubah (video baru setiap jam). Firebase tidak bisa proxy ke Replit backend, jadi GSC mengakses endpoint ini langsung via URL Replit di sitemap index.

## Static Placeholder Files (frontend/)

`frontend/robots.txt`, `frontend/sitemap.xml`, `frontend/sitemap-pages.xml` berisi placeholder `__SITE_URL__` dan `__LASTMOD__`. Ini untuk Firebase Hosting (express.static tidak serve mereka di dev karena seo.js didahulukan).

## deploy.sh — SEO Patching

deploy.sh resolve `SITE_URL` dari env atau auto-detect dari `.firebaserc` (default: `https://x-pornhub.web.app`), lalu:
1. Backup ketiga file SEO
2. `sed` replace `__SITE_URL__` dan `__LASTMOD__`
3. Deploy Firebase
4. Restore via `trap EXIT` (sukses maupun gagal)

**Why:** Sama dengan pola backup/restore config.js — file tetap berisi placeholder di git, di-patch hanya saat deploy, lalu dikembalikan.

## Meta Tags

Kedua `index.html` dan `detail.html` punya:
- Open Graph: type, site_name, title, description, url, image (`/og-image.jpg`), locale `id_ID`
- Twitter Card: `summary_large_image`
- `<link rel="canonical" id="canonicalTag">` — diupdate JS ke URL absolut
- `hreflang="id"` + `hreflang="x-default"`
- `robots: index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1`
- GSC verification: `nrRcTHPqVpXu-JtbC2A-cz-mm6FgS6yfJ_XLnFBft8Y`
- `<link rel="manifest" href="/manifest.json">` + `<meta name="theme-color" content="#1e1e1e">`

### Detail page — JS updates meta setelah data load (detail.js renderVideo)

```js
setMeta('ogTitle', `@${username} — X VideoTools`);
setMeta('ogImage', thumbProxy);  // via /api/bh/proxy-thumb
// + twitterTitle, twitterImage, canonicalTag
// + JSON-LD VideoObject inject ke #jsonLdVideo
```

### Homepage — inline script inject JSON-LD

```html
<script type="application/ld+json" id="jsonLdSite"></script>
<script>(function(){ /* inject WebSite + SearchAction */ })();</script>
```

## OG Image

`frontend/og-image.jpg` — screenshot situs (1220×1688px portrait). Semua `og:image` dan `twitter:image` menunjuk ke `/og-image.jpg`.

## Analytics

| Tool | ID |
|------|----|
| Google Tag Manager | `GTM-PSC8VBGN` |
| Google Analytics 4 | `G-MLDNS3GDJH` |

Posisi di HTML (kedua file):
- GTM `<head>` script → baris pertama setelah `<head>` (sebelum semua tag lain)
- GA4 gtag.js → tepat setelah GTM di `<head>`
- GTM noscript `<iframe>` → tepat setelah tag `<body>` pembuka

## Google Search Console

- Property type: URL prefix
- Domain: `https://x-pornhub.web.app`
- Verification method: HTML meta tag (`nrRcTHPqVpXu-JtbC2A-cz-mm6FgS6yfJ_XLnFBft8Y`)
- Sitemap submitted: `https://x-pornhub.web.app/sitemap.xml`
- Status: verified & sitemap submitted
