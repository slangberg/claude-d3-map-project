# Phase 1: Run on Vercel

Fix what breaks when the app runs on Vercel. A local production-mode preview confirmed two of these issues (uploads returning 404, and the home page frozen at build time).

## 1. SQLite → Postgres
Vercel has no persistent disk, so the SQLite file can't work there.
- [x] `schema.prisma`: `provider = "postgresql"`, `url = env("DATABASE_URL")`, `directUrl = env("DATABASE_URL_UNPOOLED")`
- [x] Replace the SQLite migrations with a single Postgres baseline migration (`prisma migrate diff --from-empty`)
- [x] Add an index on `Pin(mapId, order)`, used by every map load
- [x] Build script: `prisma migrate deploy && next build`, so every deploy applies pending migrations (`postinstall` runs `prisma generate`)
- [x] `.env.example` lists every variable

## 2. Uploads → R2
Vercel's file system doesn't keep files, its ~4.5 MB request limit blocks large backgrounds, and Next's production server doesn't serve files added to `public/` after it starts.

Flow: `POST /api/uploads/presign` → browser `PUT`s the file to storage → `POST /api/uploads/complete` → the server checks the file and returns `{ url, width, height }`.

- [x] `Asset` model tracks every upload (`pending` → `ready`)
- [x] `src/lib/storage.ts`: R2 through the S3 API, plus a **local driver** when R2 isn't configured, so local development and tests work without a Cloudflare account. The local driver is refused in production.
- [x] Object keys from validated content types, never the user's filename
- [x] `complete` checks magic bytes, reads dimensions, and rejects SVGs containing script or event handlers
- [x] Maps and pins only accept URLs of `ready` assets
- [x] Deleting a map deletes its stored files
- [x] Client: one `uploadAsset()` helper used by all three upload spots
- [x] Remove the old `/api/upload/*` routes and `public/uploads/`

## 3. Build-time fixes
- [x] Home page renders per request (`force-dynamic`), so new maps appear
- [x] Remove the invalid `X-Frame-Options: ALLOWALL` header (keep `frame-ancestors *`)
- [x] README: correct the API method (`PUT`, not `PATCH`) and setup steps

## Done when
- [x] `npm run build` passes, and a local production build works end to end (create map → upload → pins → embed)
- [ ] A Vercel preview deploy works against Neon and R2 (needs phase 0)
