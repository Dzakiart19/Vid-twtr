// SEO routes — robots.txt, sitemap-index, sitemap-pages, sitemap-videos
// Dipasang SEBELUM express.static supaya override file placeholder di frontend/
const express = require('express');
const router  = express.Router();
const { scrapeHomepage } = require('../scraper');

// ── Resolve URL situs saat ini ─────────────────────────────────────────────────
function getSiteUrl(req) {
  const domain = process.env.REPLIT_DOMAINS?.split(',')[0]?.trim();
  return process.env.SITE_URL
    || (domain ? `https://${domain}` : `${req.protocol}://${req.get('host')}`);
}

function escXml(str) {
  return String(str || '')
    .replace(/&/g,  '&amp;')
    .replace(/</g,  '&lt;')
    .replace(/>/g,  '&gt;')
    .replace(/"/g,  '&quot;')
    .replace(/'/g,  '&apos;');
}

// ── GET /robots.txt ────────────────────────────────────────────────────────────
router.get('/robots.txt', (req, res) => {
  const siteUrl = getSiteUrl(req);
  res.type('text/plain').send(
`User-agent: *
Allow: /
Disallow: /api/
Disallow: /detail
Disallow: /*?q=
Crawl-delay: 2

User-agent: Googlebot
Allow: /
Disallow: /api/
Crawl-delay: 1

User-agent: Bingbot
Allow: /
Disallow: /api/
Crawl-delay: 2

Sitemap: ${siteUrl}/sitemap.xml
`);
});

// ── GET /sitemap.xml → sitemap index ──────────────────────────────────────────
router.get('/sitemap.xml', (req, res) => {
  const siteUrl = getSiteUrl(req);
  const today   = new Date().toISOString().split('T')[0];
  res.type('application/xml').send(`<?xml version="1.0" encoding="UTF-8"?>
<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <sitemap>
    <loc>${siteUrl}/sitemap-pages.xml</loc>
    <lastmod>${today}</lastmod>
  </sitemap>
  <sitemap>
    <loc>${siteUrl}/sitemap-videos.xml</loc>
    <lastmod>${today}</lastmod>
  </sitemap>
</sitemapindex>`);
});

// ── GET /sitemap-pages.xml ─────────────────────────────────────────────────────
router.get('/sitemap-pages.xml', (req, res) => {
  const siteUrl = getSiteUrl(req);
  const today   = new Date().toISOString().split('T')[0];
  res.type('application/xml').send(`<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url>
    <loc>${siteUrl}/</loc>
    <changefreq>hourly</changefreq>
    <priority>1.0</priority>
    <lastmod>${today}</lastmod>
  </url>
  <url>
    <loc>${siteUrl}/?ranking=24h</loc>
    <changefreq>hourly</changefreq>
    <priority>0.9</priority>
    <lastmod>${today}</lastmod>
  </url>
  <url>
    <loc>${siteUrl}/?ranking=3d</loc>
    <changefreq>daily</changefreq>
    <priority>0.8</priority>
    <lastmod>${today}</lastmod>
  </url>
  <url>
    <loc>${siteUrl}/?ranking=7d</loc>
    <changefreq>weekly</changefreq>
    <priority>0.7</priority>
    <lastmod>${today}</lastmod>
  </url>
</urlset>`);
});

// ── GET /sitemap-videos.xml ────────────────────────────────────────────────────
// Video sitemap Google format — scrape 3 halaman homepage (~60–90 video)
router.get('/sitemap-videos.xml', async (req, res) => {
  const siteUrl = getSiteUrl(req);
  const today   = new Date().toISOString().split('T')[0];

  let videos = [];
  try {
    const pages = await Promise.all([
      scrapeHomepage(1),
      scrapeHomepage(2),
      scrapeHomepage(3),
    ]);
    for (const p of pages) {
      if (p.videos?.length) videos.push(...p.videos);
    }
  } catch (e) {
    console.warn('[SEO] sitemap-videos scrape failed:', e.message);
  }

  const entries = videos.map(v => {
    const loc       = `${siteUrl}/video/${escXml(v.slug)}`;
    const thumbUrl  = v.thumbnail
      ? `${siteUrl}/api/bh/proxy-thumb?url=${encodeURIComponent(v.thumbnail)}`
      : '';
    const titleStr  = v.username ? `@${v.username}` : v.slug;
    const descStr   = `Video Twitter dari @${v.username || v.slug}`;

    return `  <url>
    <loc>${loc}</loc>
    <lastmod>${today}</lastmod>
    <changefreq>monthly</changefreq>
    <priority>0.6</priority>
    <video:video>
      <video:content_loc>${loc}</video:content_loc>${thumbUrl ? `
      <video:thumbnail_loc>${escXml(thumbUrl)}</video:thumbnail_loc>` : ''}
      <video:title>${escXml(titleStr)}</video:title>
      <video:description>${escXml(descStr)}</video:description>
      <video:family_friendly>no</video:family_friendly>
    </video:video>
  </url>`;
  }).join('\n');

  res.type('application/xml').send(`<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:video="http://www.google.com/schemas/sitemap-video/1.1">
${entries}
</urlset>`);
});

module.exports = router;
