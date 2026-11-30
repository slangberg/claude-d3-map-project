# Development

## Run it locally

Requirements: Node.js 20+ and PostgreSQL. On macOS:

```bash
brew install postgresql@17 && brew services start postgresql@17 && createdb svgmap
```

```bash
npm install                 # also generates the Prisma client
cp .env.example .env        # then edit DATABASE_URL, BETTER_AUTH_SECRET, …
npx prisma migrate deploy   # create the tables
npm run dev                 # http://localhost:3001
```

Generate a local auth secret with `openssl rand -base64 32`. With `AUTH_EMAIL_PASSWORD=true` you can sign up with any email; no email is sent. With the `R2_*` variables unset, uploads are stored in `.uploads/` using the same flow as production.

## Environment variables

| Variable | Needed for | Notes |
|---|---|---|
| `DATABASE_URL` | Database | Pooled connection (Neon) or local Postgres |
| `DATABASE_URL_UNPOOLED` | Migrations | Direct connection; same as above locally |
| `BETTER_AUTH_SECRET` | Sessions | Random 32 bytes; different per environment |
| `BETTER_AUTH_URL` | Auth callbacks | The app's public URL; previews use their own URL automatically |
| `BETTER_AUTH_TRUSTED_ORIGINS` | Optional | Extra origins allowed to call the auth API |
| `AUTH_EMAIL_PASSWORD` | Sign-in | `true` enables email + password |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | Optional | Shows "Continue with Google" |
| `APPLE_CLIENT_ID`, `APPLE_TEAM_ID`, `APPLE_KEY_ID`, `APPLE_PRIVATE_KEY` | Optional | Shows "Continue with Apple" (production domains only) |
| `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_BUCKET` | Uploads | All four (plus the URL below) switch storage to R2 |
| `ASSET_PUBLIC_BASE_URL` | Uploads | Public URL serving the bucket, no trailing slash |

## Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Dev server with hot reload |
| `npm run build` | `prisma migrate deploy`, then a production build with type checking |
| `npm run start` | Serve the production build |
| `npm run lint` | ESLint |
| `npm run db:migrate` | Create and apply a migration after editing `schema.prisma` |
| `npm run db:studio` | Browse the database in Prisma Studio |
| `npm run storybook` | Storybook at http://localhost:6006 |
| `npm run build-storybook` | Static Storybook build in `storybook-static/` |

## UI components and Storybook

- **shadcn/ui** components live in `src/components/ui/` (config in `components.json`). Add more with `npx shadcn@latest add <name>` rather than writing them by hand.
- App components go in `common/` (shared), `editor/`, `viewer/` or `auth/`.
- Colours are theme tokens in `src/app/globals.css`; use classes like `bg-background`, `text-muted-foreground` or `bg-canvas` instead of fixed colours, so both themes work.
- Every new component gets a `*.stories.tsx` next to it. Use the fixtures and decorators in `src/stories/` (`sampleMap`, `samplePins`, `withMapCanvas`, `withWidth`) so stories don't need the database.
- Some stories have play functions that click and type; they run in the Storybook UI's Interactions panel.

## Deploying

Vercel deploys on every push: **branches → protected preview URLs, `main` → production**. Each build applies pending migrations first, so a schema change and the code that uses it ship together. Keep migrations backward-compatible (add, deploy, then remove later), since previews and production currently share one database.

Service setup (Vercel, Neon, R2 buckets and CORS, auth secrets) is recorded step by step in [launch-plan/](../launch-plan/README.md).

## How it was tested

There's no automated test suite in the repo yet (Storybook play functions cover some component interactions). Each phase was verified with scripted end-to-end runs against a local **production build** (`next start`, not the dev server, which hides some production-only behavior), plus checks in a real browser:

- **Uploads (23 checks):**
  - the full presign → upload → complete flow, and image dimensions read correctly
  - rejection of scripted SVGs, mismatched file types, oversized files, PNG icons, arbitrary URLs and path traversal
  - files are deleted along with the map
- **Accounts (39 checks):**
  - two users plus a signed-out visitor
  - 401 / 404 on every write path
  - an editor redirect for signed-out visitors
  - a field whitelist on pin updates
  - legacy maps with no owner stay view-only
  - account deletion removes the user's maps, files and session
- **Sign in with Apple:** the client-secret JWT verified against the key's public half (issuer, audience, subject, key ID, 150-day expiry), and the Google and Apple redirect URLs checked.
- **On Vercel:** an upload from a preview deployment into the dev R2 bucket, then checks of the live production site.

Turning those runs into a committed test suite (and a CI job) is the first item for the next round of work.

## Known limitations

- **Previews share production's database.** Turning on Neon's per-preview branching would isolate them.
- **No email verification or password reset** until an email provider is added.
- **Preview uploads use the dev bucket's `r2.dev` URL**, which is rate-limited; production serves from `cdn.pinscape.io`.
- **Rate limiting** is per serverless instance.
- **Large raster images load whole;** there's no deep-zoom tiling.
- **The embed layout renders its own `<html>`** inside the root layout. Browsers merge the two and it works, but the markup is invalid; moving the embed route into its own route group with a separate root layout would fix it.
- **Lint:** one existing warning in `EditorCanvas.tsx`.
