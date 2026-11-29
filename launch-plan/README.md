# Launch Plan: Vercel + Neon + R2

How Pinscape (formerly SVG Map Builder) goes from a local prototype to a live product. The goal is to ship and focus on the product, so this plan uses managed platforms set up through their dashboards and CLIs rather than infrastructure-as-code.

(An AWS version of this plan, with CDK infrastructure, is on the `infra/aws-cdk` branch.)

## Stack

| Piece | Service | Cost |
|---|---|---|
| App hosting | **Vercel**: Next.js runs natively, with a preview deploy per branch | $0 on Hobby (non-commercial), $20/month on Pro |
| Database | **Neon** Postgres, with a database branch per preview deploy | $0 (free tier, pauses when idle) |
| Uploads | **Cloudflare R2**: browser uploads through presigned URLs, served from `cdn.pinscape.io` | $0 up to 10 GB, no egress fees |
| Accounts | **Better Auth**: email + password now; Google + Apple later. Users stored in our Postgres | $0 |
| Domain | `pinscape.io`: app at `www.pinscape.io` (Vercel), uploads at `cdn.pinscape.io` (R2). Registered at Vercel, DNS on Cloudflare | $46/year renewal |

## Phases

| # | Plan | Status |
|---|---|---|
| 0 | [Set up accounts](00-setup.md): Vercel, Neon, Cloudflare + R2 | ✅ Done (Google/Apple sign-in deferred) |
| 1 | [Run on Vercel](01-run-on-vercel.md): Postgres, R2 uploads, build-time fixes | ✅ Done (verified on a Vercel preview) |
| 2 | [Accounts](02-accounts.md): Better Auth, map ownership, API authorization | 🟡 Code done and Vercel configured; needs merge to `main` to go live |
| 3 | [Launch](03-launch.md): security, monitoring, domain, legal | ⬜ Not started |

**Production currently runs pre-accounts code** (deployed from `launch/vercel` at import), so anyone with the URL can edit maps until `main` is updated with phase 2. See [02-accounts.md](02-accounts.md) step 5.

## Status legend

⬜ Not started · 🟡 In progress · ✅ Done
