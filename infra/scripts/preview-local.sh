#!/usr/bin/env bash
# Runs the production build locally, the way Lambda runs it:
#   run.sh → start.cjs → Next standalone server.js
# Uses the local database from ../.env and serves static files itself (on AWS,
# CloudFront serves /_next/static from S3 instead).
#
# Usage: npm run preview:local   (then open http://localhost:3001)
set -euo pipefail

INFRA_DIR="$(cd "$(dirname "$0")/.." && pwd)"
APP_DIR="$(cd "$INFRA_DIR/.." && pwd)"
OUT="$INFRA_DIR/.build/preview"
PORT="${PORT:-3001}"

cd "$APP_DIR"
npx prisma generate >/dev/null
BUILD_STANDALONE=1 npx next build

rm -rf "$OUT"
mkdir -p "$OUT"
cp -R .next/standalone/. "$OUT/"
cp -R public "$OUT/public"
cp -R .next/static "$OUT/.next/static"
mkdir -p "$OUT/node_modules"
cp -R node_modules/.prisma "$OUT/node_modules/"   # includes this machine's native engine
cp "$INFRA_DIR/runtime/start.cjs" "$OUT/start.cjs"
rm -f "$OUT"/.env*

# Resolve a relative SQLite path (file:./dev.db, relative to prisma/) to absolute.
DATABASE_URL="$(grep -E '^DATABASE_URL=' .env | head -1 | cut -d= -f2- | tr -d '"')"
if [[ "$DATABASE_URL" == file:./* ]]; then
  DATABASE_URL="file:$APP_DIR/prisma/${DATABASE_URL#file:./}"
fi

# public/uploads is gitignored local state; link it so existing uploads show.
rm -rf "$OUT/public/uploads"
ln -s "$APP_DIR/public/uploads" "$OUT/public/uploads"

cd "$OUT"
echo "▶ Production build on http://localhost:$PORT"
DATABASE_URL="$DATABASE_URL" NODE_ENV=production PORT="$PORT" HOSTNAME=127.0.0.1 exec node start.cjs
