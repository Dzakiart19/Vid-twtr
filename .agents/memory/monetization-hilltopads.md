---
name: Monetization (Hilltopads) ad zones
description: Table of active Hilltopads ad scripts/zones and why the VAST tag URL is hardcoded server-side — read before any dead-code cleanup audit.
---

## Active ad zones (do NOT delete during cleanup audits)

| Zona | Tipe | Domain script | Lokasi |
|------|------|----------------|--------|
| Popunder | JS + anti-AdBlock | `new-split.com` | Sebelum `</body>` di `index.html` & `detail.html` |
| Banner 300x250 | JS script | `grounded-opposite.com` (path `bAX...`) | `index.html`: sebelum pagination. `detail.html`: sebelum "Mobile Related" |
| Video Slider | JS script | `grounded-opposite.com` (path `bDX...`) | Sebelum `</body>` di `index.html` & `detail.html` |
| VAST 3.0 pre-roll | Video ad, custom player | `organic-package.com` | Diputar via `frontend/js/lib/vast.js` di `detail.html`, dipicu saat klik overlay play, sebelum video utama load |

These are obfuscated/minified third-party snippets by design (typical of ad networks) — do not mistake them for malware or the old deleted `ads.js`.

Also present: `frontend/caa9d6b2c36e03387253.txt` (Hilltopads site-ownership verification file, must stay at Firebase Hosting root) and `<meta name="referrer" content="no-referrer-when-downgrade">` in both HTML `<head>`s (Hilltopads bonus-revenue requirement).

## Why the VAST ad tag URL is hardcoded server-side

`backend/routes/vast.js` exposes `GET /api/bh/vast-tag` with **no query param** — the Hilltopads VAST XML URL is a constant in the route file, not client-supplied.

**Why:** an endpoint that fetches an arbitrary client-given URL is an open SSRF proxy. This app already has a deliberate whitelist pattern for `proxy-thumb`/`proxy-video` (allowed hosts only); hardcoding the single ad-tag URL server-side is the equivalent safeguard for a proxy that otherwise has no legitimate reason to accept a URL param at all.

**How to apply:** if Hilltopads (or another network) rotates the ad tag URL, update the constant in `backend/routes/vast.js` directly — do not turn it into a query param to "make it flexible."

The frontend player (`frontend/js/lib/vast.js`) is a custom minimal VAST 3.0 parser (not a third-party library), fails open to the real video if the ad fails to load or times out (8s), and fires standard tracking pings (impression, quartiles, complete, skip, click, error) via `new Image().src`.
