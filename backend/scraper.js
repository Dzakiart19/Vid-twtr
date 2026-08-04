// Core scraper — monsnode.com (Twitter video aggregator)
const { fetchPage, BASE_URL } = require('./lib/fetcher');
const { getCached, setCache } = require('./lib/cache');
const { parseVideoCards, hasMorePages } = require('./lib/parser');

const MAX_PAGE = 200;

// ── Helpers ───────────────────────────────────────────────────────────────────

// Monsnode sometimes returns "Data does not exist." (21 bytes) for empty pages
function isEmptyResponse(html) {
  return !html || html.trim().length < 50 || html.includes('Data does not exist');
}

function buildTotalPages(html, page, videoCount) {
  // If this page has no videos, there's nothing beyond it
  if (videoCount === 0) return page;
  return hasMorePages(html) ? page + 5 : page;
}

// ── Homepage (latest videos) ──────────────────────────────────────────────────
async function scrapeHomepage(page = 1) {
  page = parseInt(page);
  if (isNaN(page) || page < 1) page = 1;
  if (page > MAX_PAGE) page = MAX_PAGE;

  // monsnode: page 1 = /, page N = /?page=N-1
  const url = page === 1 ? `${BASE_URL}/` : `${BASE_URL}/?page=${page - 1}`;
  const html = await fetchPage(url);

  if (isEmptyResponse(html)) return { videos: [], totalPages: page, page };

  const videos = parseVideoCards(html);

  return {
    videos,
    totalPages: buildTotalPages(html, page, videos.length),
    page,
  };
}

// ── Ranking ────────────────────────────────────────────────────────────────────
async function scrapeRanking(period = '24h', page = 1) {
  page = parseInt(page);
  if (isNaN(page) || page < 1) page = 1;
  if (page > MAX_PAGE) page = MAX_PAGE;
  if (!['24h', '3d', '7d'].includes(period)) period = '24h';

  const base = `${BASE_URL}/?ranking=1&period=${period}`;
  const url  = page === 1 ? base : `${base}&page=${page - 1}`;
  const html = await fetchPage(url);

  if (isEmptyResponse(html)) return { videos: [], totalPages: page, page, period };

  const videos = parseVideoCards(html);

  return {
    videos,
    totalPages: buildTotalPages(html, page, videos.length),
    page,
    period,
  };
}

// ── Search ────────────────────────────────────────────────────────────────────
async function scrapeSearch(q, page = 1) {
  page = parseInt(page);
  if (isNaN(page) || page < 1) page = 1;
  if (page > MAX_PAGE) page = MAX_PAGE;

  const base = `${BASE_URL}/search.php?search=${encodeURIComponent(q)}&u=ja`;
  const url  = page === 1 ? base : `${base}&page=${page - 1}`;
  const html = await fetchPage(url);

  if (isEmptyResponse(html)) return { videos: [], totalPages: page, page, q };

  const videos = parseVideoCards(html);

  return {
    videos,
    totalPages: buildTotalPages(html, page, videos.length),
    page,
    q,
  };
}

// ── Fetch video URL from twjn.php (base64 encoded) ───────────────────────────
async function fetchVideoUrl(dbId) {
  const cacheKey = `twjn_${dbId}`;
  const cached   = getCached(cacheKey);
  if (cached) return cached;

  const url  = `${BASE_URL}/twjn.php?v=${dbId}`;
  const html = await fetchPage(url);

  // Extract all atob('...') calls — first = video URL, second = tweet URL
  const atobMatches = [...html.matchAll(/atob\('([A-Za-z0-9+/=]+)'\)/g)];

  let videoUrl = '';
  let tweetUrl = '';

  if (atobMatches.length >= 1) {
    try { videoUrl = Buffer.from(atobMatches[0][1], 'base64').toString('utf-8'); } catch (_) {}
  }
  if (atobMatches.length >= 2) {
    try { tweetUrl = Buffer.from(atobMatches[1][1], 'base64').toString('utf-8'); } catch (_) {}
  }

  const result = { videoUrl, tweetUrl };
  if (videoUrl) setCache(cacheKey, result);
  return result;
}

// ── Video detail ──────────────────────────────────────────────────────────────
async function scrapeVideoDetail(slug) {
  // slug = tweet ID (numeric string)
  const url  = `${BASE_URL}/v${slug}`;
  const html = await fetchPage(url);

  // Validate this is an actual detail page (not homepage fallback)
  if (!html.includes('redirect.php?v=') || !html.includes('class="container"')) {
    const err = new Error('SOURCE_404');
    err.sourceStatus = 404;
    throw err;
  }

  // Username from page <title>
  const titleM  = html.match(/<title>([^|<]+)/);
  const username = titleM ? titleM[1].trim() : 'unknown';

  // Thumbnail from img inside .left-column
  const thumbM   = html.match(/class="left-column"[\s\S]{0,500}?<img[^>]+src="([^"]+)"/);
  const thumbnail = thumbM ? thumbM[1] : '';

  // DB ID from first redirect.php link in left-column
  const dbM  = html.match(/class="left-column"[\s\S]{0,200}?redirect\.php\?v=(\d+)/);
  const dbId = dbM ? dbM[1] : '';

  // Fetch video URL from twjn.php
  let videoUrl = '';
  let tweetUrl = '';
  if (dbId) {
    try {
      const result = await fetchVideoUrl(dbId);
      videoUrl = result.videoUrl;
      tweetUrl = result.tweetUrl;
    } catch (e) {
      console.warn('[DETAIL] failed to fetch video URL:', e.message);
    }
  }

  // Cache embed URL
  if (videoUrl) setCache(`embed_${slug}`, videoUrl);

  // Related videos from #scroll div
  const scrollIdx = html.indexOf('id="scroll"');
  const related   = scrollIdx >= 0
    ? parseVideoCards(html.substring(scrollIdx)).slice(0, 12)
    : [];

  return {
    slug,
    title:       username,
    username,
    description: '',
    thumbnail,
    duration:    '',
    postedAgo:   '',
    postedAt:    '',
    categories:  [],
    related,
    embedUrl:    videoUrl,
    videoUrl,
    tweetUrl,
    dbId,
    views:  '',
    likes:  '',
  };
}

// ── Resolve embed URL (used by /embed endpoint) ───────────────────────────────
async function resolveEmbedUrl(slug) {
  const cacheKey = `embed_${slug}`;
  const cached   = getCached(cacheKey);
  if (cached) return cached;

  try {
    const data = await scrapeVideoDetail(slug);
    if (data.videoUrl) {
      setCache(cacheKey, data.videoUrl);
      return data.videoUrl;
    }
  } catch (e) {
    console.error('[RESOLVE-EMBED]', e.message);
  }
  return null;
}

// ── Ranking period list ───────────────────────────────────────────────────────
function getRankingPeriods() {
  return [
    { value: '24h', label: '24 Jam' },
    { value: '3d',  label: '3 Hari' },
    { value: '7d',  label: '1 Minggu' },
  ];
}

module.exports = {
  scrapeHomepage,
  scrapeRanking,
  scrapeSearch,
  scrapeVideoDetail,
  resolveEmbedUrl,
  fetchVideoUrl,
  getRankingPeriods,
};
