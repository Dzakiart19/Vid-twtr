#!/bin/bash
set -e

echo "================================================"
echo " X (Twitter) Video Tools — Deploy to Firebase Hosting"
echo "================================================"

CONFIG="frontend/config.js"

# ── Tentukan REPLIT_BACKEND_URL ──────────────────────────────────────
# Prioritas 1: env var sudah di-set di shell
# Prioritas 2: baca dari .replit [userenv.shared] (tidak ter-export otomatis ke terminal)
# Prioritas 3: baca dari config.js yang sudah terpatch sebelumnya
if [ -n "$REPLIT_BACKEND_URL" ]; then
  BACKEND_URL="$REPLIT_BACKEND_URL"
  BACKEND_LABEL="env var REPLIT_BACKEND_URL"
else
  # Baca dari .replit → REPLIT_BACKEND_URL = "https://..."
  BACKEND_URL=$(grep -A5 '\[userenv' .replit 2>/dev/null \
    | grep 'REPLIT_BACKEND_URL' \
    | sed 's/.*= *"\(.*\)"/\1/' \
    | head -1)
  if [ -n "$BACKEND_URL" ]; then
    BACKEND_LABEL=".replit [userenv]"
  else
    # Fallback: ekstrak URL dari config.js yang sudah terpatch
    BACKEND_URL=$(grep -o "https://[a-zA-Z0-9._-]*\.replit\.app" "$CONFIG" 2>/dev/null | head -1)
    if [ -n "$BACKEND_URL" ]; then
      BACKEND_LABEL="config.js (sudah terpatch)"
    else
      echo ""
      echo " ❌ ERROR: REPLIT_BACKEND_URL tidak ditemukan."
      echo ""
      echo " Pastikan .replit punya entry berikut di [userenv.shared]:"
      echo "   REPLIT_BACKEND_URL = \"https://<nama-proyek>.replit.app\""
      echo ""
      echo " Atau jalankan dengan:"
      echo "   REPLIT_BACKEND_URL=https://... bash deploy.sh"
      echo ""
      exit 1
    fi
  fi
fi

echo ""
echo "[1/5] Backend ($BACKEND_LABEL): $BACKEND_URL"

# ── Tentukan SITE_URL (domain Firebase Hosting) ───────────────────────
# Prioritas 1: env var SITE_URL
# Prioritas 2: default Firebase URL dari .firebaserc
if [ -z "$SITE_URL" ]; then
  FB_PROJECT=$(grep -o '"default"[[:space:]]*:[[:space:]]*"[^"]*"' .firebaserc 2>/dev/null \
    | sed 's/.*: *"\(.*\)"/\1/' | head -1)
  if [ -n "$FB_PROJECT" ]; then
    SITE_URL="https://${FB_PROJECT}.web.app"
  else
    SITE_URL="https://x-pornhub.web.app"
  fi
fi
LASTMOD=$(date -u +%Y-%m-%d)
echo "     Site URL: $SITE_URL"

# ── Backup & patch config.js + SEO static files ──────────────────────
cp "$CONFIG" "${CONFIG}.bak"
cp "frontend/robots.txt"         "frontend/robots.txt.bak"
cp "frontend/sitemap.xml"        "frontend/sitemap.xml.bak"
cp "frontend/sitemap-pages.xml"  "frontend/sitemap-pages.xml.bak"

# Restore semua file yang di-patch setelah deploy (sukses maupun gagal)
restore_all() {
  if [ -f "${CONFIG}.bak" ]; then
    mv "${CONFIG}.bak" "$CONFIG"
    echo " config.js dikembalikan ke placeholder."
  fi
  for f in robots.txt sitemap.xml sitemap-pages.xml; do
    if [ -f "frontend/${f}.bak" ]; then
      mv "frontend/${f}.bak" "frontend/${f}"
    fi
  done
  # Hapus sitemap-videos.xml yang digenerate (bukan file tracked di git)
  rm -f "frontend/sitemap-videos.xml"
  echo " File SEO dikembalikan ke placeholder."
}
trap restore_all EXIT

# Patch config.js
sed -i "s|__REPLIT_BACKEND_URL__|${BACKEND_URL}|g" "$CONFIG"
echo "[2/5] config.js sudah di-patch dengan URL backend."

# Patch SEO static files
for f in frontend/robots.txt frontend/sitemap.xml frontend/sitemap-pages.xml; do
  sed -i "s|__SITE_URL__|${SITE_URL}|g"  "$f"
  sed -i "s|__LASTMOD__|${LASTMOD}|g"    "$f"
done
echo "[3/5] robots.txt & sitemap files di-patch dengan Site URL."

# ── Generate sitemap-videos.xml dari backend ─────────────────────────
# Penting: Firebase tidak bisa serve sitemap-videos.xml secara dinamis,
# jadi kita generate statis dari endpoint Replit sebelum deploy.
echo "[4/5] Generate sitemap-videos.xml dari backend..."
HTTP_STATUS=$(curl -s -o "frontend/sitemap-videos.xml" \
  -w "%{http_code}" \
  --max-time 60 \
  "${BACKEND_URL}/sitemap-videos.xml")

if [ "$HTTP_STATUS" = "200" ]; then
  VIDEO_COUNT=$(grep -c "<loc>" "frontend/sitemap-videos.xml" 2>/dev/null || echo "0")
  echo "     sitemap-videos.xml OK — ${VIDEO_COUNT} URL video"
else
  echo " ⚠️  sitemap-videos.xml gagal (HTTP $HTTP_STATUS) — deploy tanpa file ini"
  rm -f "frontend/sitemap-videos.xml"
fi

# ── Deploy ke Firebase Hosting ────────────────────────────────────────
echo "[5/5] Deploying ke Firebase Hosting (project: x-pornhub)..."

npx firebase-tools deploy --only hosting --project x-pornhub

echo ""
echo "================================================"
echo " Deploy selesai!"
echo " Live di: https://x-pornhub.web.app"
echo " Backend : $BACKEND_URL"
echo "================================================"
