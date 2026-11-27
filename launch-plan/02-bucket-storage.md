# 2. S3 Uploads

Move background images and pin icons from `public/uploads/` to S3, served from their own CloudFront domain (decision D3).

## Infrastructure: ✅ done

`infra/lib/constructs/uploads.ts`:
- Private bucket with all public access blocked, SSL enforced, CORS for presigned `PUT`, and incomplete multipart uploads aborted after 1 day
- CloudFront with origin access control, caching enabled, and a sandboxing CSP (`default-src 'none'; … sandbox`) plus `nosniff`, so a script in an SVG can't run
- The app Lambda gets `UPLOADS_BUCKET` and `ASSET_PUBLIC_BASE_URL`, plus read, write and delete on the bucket. It reaches S3 through the VPC gateway endpoint

## Upload flow

```
Browser                         API (Lambda)                     S3
  │ 1. POST /api/uploads/presign  │                                │
  │   {kind, contentType, size}  ─▶ check type, size, auth         │
  │                               │ create Asset row (pending)     │
  │ ◀── {assetId, uploadUrl}      │ sign PUT (5 min expiry)        │
  │ 2. PUT file ──────────────────┼───────────────────────────────▶│
  │ 3. POST /api/uploads/complete │                                │
  │   {assetId}                  ─▶ GetObject ◀────────────────────│
  │                               │ check magic bytes, image-size, │
  │                               │ sanitize SVG, mark ready       │
  │ ◀── {url, width, height}      │                                │
```

Files go straight to S3, so uploads up to 20 MB never pass through Lambda (whose request payload limit is 6 MB). `complete` returns the same `{ url, width, height }` the current background route returns.

## App tasks

### Data model
- [ ] `Asset` model: `id`, `key` (unique), `kind` (`background` | `icon`), `contentType`, `size`, `width?`, `height?`, `status` (`pending` | `ready`), `userId` (plan 03), `createdAt`
- [ ] Keep `Map.backgroundUrl` and `Pin.iconUrl` as full URLs (`ASSET_PUBLIC_BASE_URL` + key)

### Server
- [ ] `npm i @aws-sdk/client-s3 @aws-sdk/s3-request-presigner`. In Lambda the SDK picks up credentials and region automatically
- [ ] Replace `src/lib/uploadFile.ts` with `src/lib/storage.ts`: `presignPut`, `getObject`, `deleteObject`, `publicUrl`
- [ ] Object keys: `<kind>s/<uuid>.<ext>`, with the extension taken from the validated content type, **not** `file.name` (which today's code trusts)
- [ ] Sign with `ContentType`, `ContentLength` and `CacheControl: public, max-age=31536000, immutable`, so S3 rejects mismatches and the CDN caches forever (keys are never reused)
- [ ] `POST /api/uploads/presign` and `POST /api/uploads/complete` as shown above. Reuse the SVG viewBox parsing from today's background route, and sanitize SVGs with `isomorphic-dompurify` before marking them `ready`
- [ ] `POST /api/maps` and pin updates only accept URLs belonging to a `ready` Asset owned by the caller
- [ ] Delete `src/app/api/upload/*`

### Client
- [ ] Add an `uploadAsset(file, kind)` helper (presign → PUT → complete), and use it in `BackgroundUploader`, `IconUploader` and `maps/new/page.tsx`
- [ ] Upload progress using `XMLHttpRequest` upload events

### Cleanup
- [ ] On map delete: delete the background object and any icons used only by that map
- [ ] Orphan sweep (infra follow-up): an EventBridge Scheduler rule invoking a Lambda that deletes `pending` assets older than 1 hour
- [ ] Remove `public/uploads/` and its `.gitignore` rules

### Local development
- [ ] Use the deployed dev bucket: `AWS_PROFILE` plus `UPLOADS_BUCKET` and `ASSET_PUBLIC_BASE_URL` from the `MapApp-dev` outputs in `.env`. CORS already allows any origin for PUT

## Done when
- [ ] A 15 MB background uploads locally and on the deployed dev stack
- [ ] Nothing is written to `public/uploads/`
- [ ] Opening an uploaded SVG's URL directly shows the CloudFront uploads domain, and script inside it doesn't run
- [ ] Deleting a map removes its objects
