# Launch Plan

Plan for taking SVG Map Builder from a local prototype to a production app on AWS, with user accounts and S3 storage for uploads. The infrastructure is defined with AWS CDK in [`infra/`](../infra/README.md).

## Where we are today

| Area | Today | Production blocker |
|---|---|---|
| Infrastructure | ✅ CDK stacks written and synthesized ([`infra/`](../infra/README.md)); not deployed yet | — |
| Database | SQLite file (`prisma/dev.db`) | Lambda has no persistent disk; the app must use Aurora Postgres |
| Uploads | Written to `public/uploads/` by `src/lib/uploadFile.ts` | Same, and files are lost on every deploy |
| Accounts | None. Every map is visible to and editable by anyone | Anyone can edit or delete any map through the API |
| Home page | `/` is prerendered at build time | The map list never updates after deploy |
| Embed headers | `X-Frame-Options: ALLOWALL` + `frame-ancestors *` | `ALLOWALL` isn't a valid value (CSP is what works); clean it up |
| Dependencies | `npm audit`: 23 issues (1 critical) | Must be fixed before launch |

## Plans

| # | Plan | Depends on | Status |
|---|---|---|---|
| 0 | [Decisions](00-decisions.md) | — | ✅ Decided (custom domain still open) |
| 1 | [Database: SQLite → Aurora Postgres](01-database.md) | 0 | 🟡 Infra done, app changes not started |
| 2 | [S3 uploads](02-bucket-storage.md) | 0 | 🟡 Infra done, app changes not started |
| 3 | [Accounts with Cognito](03-accounts-auth.md) | 1 | 🟡 Infra done, app changes not started |
| 4 | [Deployment & CI/CD](04-hosting-deploy.md) | 1, 2, 3 | 🟡 Manual deploy ready, CI/CD not started |
| 5 | [Hardening & launch checklist](05-hardening.md) | 4 | ⬜ Not started |

Plans 1 and 2 don't depend on each other. Plan 3 comes after 1 so the `userId` columns are added in Postgres migrations.

## Phases

1. **Foundation** (plans 1, 2): `npm run deploy:dev` gives a working dev environment on AWS with Postgres and S3.
2. **Multi-user** (plan 3): Cognito sign-in, every map has an owner, and the API enforces ownership.
3. **Ship** (plans 4, 5): prod stage, CI/CD, monitoring, and the launch checklist.

## Status legend

⬜ Not started · 🟡 In progress / needs input · ✅ Done
