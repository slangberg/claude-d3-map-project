# Launch Plan: Vercel + Neon + R2

How SVG Map Builder goes from a local prototype to a live product. The goal is to ship and focus on the product, so this plan uses managed platforms set up through their dashboards and CLIs rather than infrastructure-as-code.

(An AWS version of this plan, with CDK infrastructure, is on the `infra/aws-cdk` branch.)

## Stack

| Piece | Service | Cost |
|---|---|---|
| App hosting | **Vercel**: Next.js runs natively, with a preview deploy per branch | $0 on Hobby (non-commercial), $20/month on Pro |
| Database | **Neon** Postgres, with a database branch per preview deploy | $0 (free tier, pauses when idle) |
| Uploads | **Cloudflare R2**: browser uploads through presigned URLs, served from `cdn.<domain>` | $0 up to 10 GB, no egress fees |
| Accounts | **Better Auth**: GitHub + Google sign-in, users stored in our Postgres | $0 |
| Domain | Needed for R2 in production (`r2.dev` URLs are rate-limited, for testing only) | ~$10/year |

## Phases

| # | Plan | Status |
|---|---|---|
| 0 | [Set up accounts](00-setup.md): Vercel, Neon, Cloudflare + R2, OAuth apps | ⬜ Not started (you) |
| 1 | [Run on Vercel](01-run-on-vercel.md): Postgres, R2 uploads, build-time fixes | 🟡 Code done; needs a Vercel preview deploy (after phase 0) |
| 2 | [Accounts](02-accounts.md): Better Auth, map ownership, API authorization | ⬜ Not started |
| 3 | [Launch](03-launch.md): security, monitoring, domain, legal | ⬜ Not started |

**Don't share the production URL until phase 2 is done.** Until then, anyone can edit or delete any map. Test on Vercel's protected preview URLs.

## Status legend

⬜ Not started · 🟡 In progress · ✅ Done
