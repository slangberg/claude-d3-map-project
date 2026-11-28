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

## Cloudflare (R2 + domain)
- [ ] Sign up and **add your domain** (buy it through Cloudflare, or move the DNS of one you own)
- [ ] Create R2 buckets: `svgmap-uploads` (production) and `svgmap-uploads-dev`
- [ ] Production bucket → Settings → **Custom domain**: `cdn.<your domain>`. Dev bucket → enable the **r2.dev** public URL
- [ ] Each bucket → Settings → **CORS policy**:

```json
[
  {
    "AllowedOrigins": ["http://localhost:3000", "https://<your-app-domain>", "https://*.vercel.app"],
    "AllowedMethods": ["PUT"],
    "AllowedHeaders": ["content-type"],
    "MaxAgeSeconds": 3600
  }
]
```

- [ ] R2 → **Manage API tokens** → create a token with *Object Read & Write* on both buckets

| Env var | Value |
|---|---|
| `R2_ACCOUNT_ID` | Cloudflare account ID |
| `R2_ACCESS_KEY_ID` / `R2_SECRET_ACCESS_KEY` | From the API token |
| `R2_BUCKET` | `svgmap-uploads` (prod) or `svgmap-uploads-dev` |
| `ASSET_PUBLIC_BASE_URL` | `https://cdn.<your domain>` (prod) or the dev bucket's `https://pub-….r2.dev` URL |

## OAuth apps (needed in phase 2)
- [ ] GitHub → Settings → Developer settings → **OAuth Apps**: one for local (`http://localhost:3000`) and one for production. Callback: `<app URL>/api/auth/callback/github`
- [ ] Google Cloud console → **Credentials → OAuth client ID** (web app). Callback: `<app URL>/api/auth/callback/google`
