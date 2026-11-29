# Phase 0: Set Up Accounts

About 30 minutes, done by you. Each step lists the values the app needs. Put them in `.env` locally (see `.env.example`) and in Vercel's project settings.

## Vercel
- [ ] Sign up and **import the GitHub repo** (framework preset: Next.js)
- [ ] Turn on **Deployment Protection** for preview deployments (Settings → Deployment Protection), so test deploys aren't public

## Neon (Postgres)
- [ ] Sign up and create a project in a region near your Vercel region (e.g. `us-east-1` / Washington, D.C.)
- [ ] Install the **Neon integration** from the Vercel Marketplace and connect it to the project. It sets `DATABASE_URL` (pooled) and `DATABASE_URL_UNPOOLED` (direct) in Vercel, and creates a database branch for each preview deploy
- [ ] For local development, copy both connection strings from the Neon console (a `dev` branch is best) into `.env`

| Env var | Value |
|---|---|
| `DATABASE_URL` | Pooled connection string (host contains `-pooler`) |
| `DATABASE_URL_UNPOOLED` | Direct connection string, used for migrations |

## Cloudflare (R2)
Done with Cloudflare's `cf` CLI (`npx cf@latest auth login` first).

| | Production | Previews + local |
|---|---|---|
| Bucket | `map-assets` | `map-assets-dev` |
| Public URL | `https://cdn.pinscape.io` (R2 custom domain) | `https://pub-f31cdc011988438499fa1bd6cb247bb7.r2.dev` |
| CORS (PUT; `content-type`, `cache-control`) | `https://www.pinscape.io`, `https://pinscape.io`, `https://claude-d3-map-project.vercel.app` | localhost:3000/3005 and all `*-sam-s-projects-6450feaf.vercel.app` previews |

```bash
npx cf@latest r2 buckets create --name map-assets-dev
npx cf@latest r2 buckets domains managed update <bucket> --enabled --force
npx cf@latest r2 buckets cors update <bucket> --rules @cors.json --force
```

- [x] Buckets, public r2.dev URLs and CORS
- [ ] R2 API token (*Object Read & Write* on both buckets), created in the dashboard: R2 → Manage API tokens
- [x] Domain: `pinscape.io` (registered at Vercel; DNS moved to Cloudflare so R2 can use it). `cdn.pinscape.io` is the `map-assets` custom domain; `ASSET_PUBLIC_BASE_URL` points at it

| Env var | Production (Vercel) | Preview (Vercel) and local `.env` |
|---|---|---|
| `R2_ACCOUNT_ID` | your account ID (`npx cf@latest auth whoami`) | same |
| `R2_BUCKET` | `map-assets` | `map-assets-dev` |
| `ASSET_PUBLIC_BASE_URL` | `https://cdn.pinscape.io` | dev r2.dev URL above |
| `R2_ACCESS_KEY_ID` / `R2_SECRET_ACCESS_KEY` | from the API token (sensitive) | same |

Secrets go in with prompts, so they never appear in shell history:

```bash
npx vercel@latest env add R2_ACCESS_KEY_ID --environment production,preview --sensitive
npx vercel@latest env add R2_SECRET_ACCESS_KEY --environment production,preview --sensitive
```

## OAuth apps (needed in phase 2)
See [02-accounts.md](02-accounts.md#to-do-you-turn-on-sign-in-in-vercel) for the callback URLs and the `vercel env add` commands.
