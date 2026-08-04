// /api/bh/vast-tag — proxy VAST 3.0 ad tag (Hilltopads) untuk hindari CORS di browser
const express = require('express');
const axios   = require('axios');
const router  = express.Router();

// VAST tag URL dari zona "Video: VAST 3.0" Hilltopads.
// Di-hardcode (bukan query param) supaya endpoint ini tidak jadi open proxy/SSRF vector.
// Update manual di sini kalau zona VAST diganti/dirotasi di dashboard Hilltopads.
const VAST_TAG_URL = 'https://organic-package.com/djm.F/zFd/GzNvv/ZSGyUS/UelmL9au/ZsUmlukvPtT/cKyZO_DGkg2nM/DMUltrNHzkIp4AOATxY_wwOIQQ';

router.get('/vast-tag', async (_req, res) => {
  try {
    const resp = await axios.get(VAST_TAG_URL, {
      responseType: 'text',
      timeout: 8_000,
      maxRedirects: 5,
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/138.0.0.0 Safari/537.36',
        'Accept':     'application/xml,text/xml,*/*',
      },
      validateStatus: s => s < 500,
    });
    res.set('Content-Type', 'application/xml; charset=utf-8');
    res.set('Cache-Control', 'no-store'); // ad tag harus selalu fresh, jangan di-cache
    res.send(resp.data);
  } catch (e) {
    console.error('[VAST-TAG]', e.message);
    res.set('Content-Type', 'application/xml; charset=utf-8');
    res.status(502).send('<VAST version="3.0"></VAST>');
  }
});

module.exports = router;
