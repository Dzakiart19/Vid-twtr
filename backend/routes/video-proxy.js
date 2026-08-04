// /api/bh/proxy-video — streaming proxy untuk video.twimg.com
// Root cause: video.twimg.com return 403 jika Referer dari domain asing.
// Fix: backend fetch tanpa Referer (atau dengan Referer x.com), lalu stream ke browser.
const express = require('express');
const axios   = require('axios');
const router  = express.Router();

const ALLOWED_VIDEO_HOSTS = [
  'video.twimg.com',
  'pbs.twimg.com',
];

router.get('/proxy-video', async (req, res) => {
  const { url } = req.query;
  if (!url) return res.status(400).send('Missing url');

  let parsed;
  try { parsed = new URL(url); } catch { return res.status(400).send('Invalid URL'); }

  if (!ALLOWED_VIDEO_HOSTS.includes(parsed.hostname)) {
    return res.status(403).send('Forbidden: host not allowed');
  }

  // Forward Range header jika ada (penting untuk seeking & mobile)
  const rangeHeader = req.headers['range'];

  try {
    const upstreamHeaders = {
      'User-Agent':      'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/138.0.0.0 Safari/537.36',
      'Accept':          '*/*',
      'Accept-Encoding': 'identity', // jangan minta gzip agar byte range valid
      // SENGAJA tidak kirim Referer — tanpa Referer twimg return 200
    };

    if (rangeHeader) {
      upstreamHeaders['Range'] = rangeHeader;
    }

    const upstream = await axios.get(url, {
      responseType: 'stream',
      headers:      upstreamHeaders,
      timeout:      30_000,
      maxRedirects: 3,
      validateStatus: s => s < 500,
    });

    // Teruskan status, content-type, content-length, accept-ranges
    res.status(upstream.status);
    const forward = ['content-type', 'content-length', 'content-range', 'accept-ranges'];
    forward.forEach(h => {
      if (upstream.headers[h]) res.set(h, upstream.headers[h]);
    });
    res.set('Cache-Control', 'public, max-age=3600');
    res.set('Access-Control-Allow-Origin', '*');

    upstream.data.pipe(res);

    upstream.data.on('error', err => {
      console.error('[PROXY-VIDEO] stream error:', err.message);
      if (!res.headersSent) res.status(500).send('Stream error');
    });

  } catch (e) {
    console.error('[PROXY-VIDEO]', e.message);
    if (!res.headersSent) res.status(502).send('Upstream error');
  }
});

module.exports = router;
