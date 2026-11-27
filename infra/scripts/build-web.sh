#!/usr/bin/env bash
# Builds the Next.js app as a standalone server and lays it out for CDK:
#   .build/web/server/   → Lambda code (standalone server + run.sh/start.cjs + Prisma engine)
#   .build/web/static/   → S3 (served at /_next/static/*)
set -euo pipefail

INFRA_DIR="$(cd "$(dirname "$0")/.." && pwd)"
APP_DIR="$(cd "$INFRA_DIR/.." && pwd)"
OUT="$INFRA_DIR/.build/web"
ENGINE_GLOB="libquery_engine-linux-arm64-openssl-3.0.x.so.node"

cd "$APP_DIR"

if ! grep -q 'provider *= *"postgresql"' prisma/schema.prisma; then
  echo "⚠️  prisma/schema.prisma is not using postgresql yet (launch-plan/01-database.md)."
  echo "   The build will work, but the deployed app can't reach Aurora until it is."
fi

npx prisma generate
BUILD_STANDALONE=1 npx next build

rm -rf "$OUT"
mkdir -p "$OUT/server" "$OUT/static/_next"

cp -R .next/standalone/. "$OUT/server/"
cp -R public "$OUT/server/public"
cp -R .next/static "$OUT/static/_next/static"

# Make sure the Linux arm64 Prisma engine is in the bundle; drop other platforms' engines.
mkdir -p "$OUT/server/node_modules"
cp -R node_modules/.prisma "$OUT/server/node_modules/"
find "$OUT/server/node_modules/.prisma" -name 'libquery_engine-*' ! -name "$ENGINE_GLOB" -delete
if ! ls "$OUT/server/node_modules/.prisma/client/$ENGINE_GLOB" >/dev/null 2>&1; then
  echo "❌ Missing $ENGINE_GLOB. Add \"linux-arm64-openssl-3.0.x\" to binaryTargets in prisma/schema.prisma." >&2
  exit 1
fi

# Local env files must never ship. Lambda env vars provide config.
rm -f "$OUT"/server/.env*

# Entrypoint: start.cjs loads the DB secret, then starts server.js.
cp "$INFRA_DIR/runtime/start.cjs" "$OUT/server/start.cjs"
cat > "$OUT/server/run.sh" <<'EOF'
#!/bin/bash
exec node start.cjs
EOF
chmod +x "$OUT/server/run.sh"

echo "✅ Web build ready: $(du -sh "$OUT/server" | cut -f1) server, $(du -sh "$OUT/static" | cut -f1) static"
