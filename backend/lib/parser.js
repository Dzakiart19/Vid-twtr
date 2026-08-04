// ── Parse video cards dari HTML monsnode.com (.listn divs) ───────────────────

function parseVideoCards(html) {
  const videos = [];

  // Split on each .listn opening div
  const parts = html.split(/<div[^>]+class="listn"/);

  for (let i = 1; i < parts.length; i++) {
    const part = parts[i];

    // Tweet ID from id="..."
    const idM = part.match(/\bid="(\d{10,20})"/);
    if (!idM) continue;
    const tweetId = idM[1];

    // Internal DB ID from redirect.php?v=NNNNN
    const dbM = part.match(/redirect\.php\?v=(\d+)/);
    if (!dbM) continue;
    const dbId = dbM[1];

    // Thumbnail — first https img src
    const thumbM = part.match(/<img[^>]+src="(https?:\/\/[^"]+)"/);
    const thumbnail = thumbM ? thumbM[1] : '';

    // Username from .user > a > div > span
    const userM = part.match(/<div class="user"[\s\S]*?<span>([^<]+)<\/span>/);
    const username = userM ? userM[1].trim() : 'anon';

    videos.push({
      slug:      tweetId,
      title:     username,
      username,
      thumbnail,
      dbId,
      duration: '',
      views:    '',
      likes:    '',
    });
  }
  return videos;
}

// ── Detect if there are more pages ───────────────────────────────────────────
function hasMorePages(html) {
  return (
    html.includes('href="?page=') ||
    html.includes("More</a>") ||
    html.includes('>More<')
  );
}

module.exports = { parseVideoCards, hasMorePages };
