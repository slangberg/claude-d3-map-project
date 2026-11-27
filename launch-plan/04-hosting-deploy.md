# 4. Deployment & CI/CD

Deploy with CDK (decision D7): `MapApp-dev` for testing, `MapApp-prod` for production.

## Manual deploy: ✅ ready

See [`infra/README.md`](../infra/README.md): `cdk bootstrap` once, then `npm run deploy:dev` and `npm run migrate:dev`. `deploy:dev` runs `scripts/build-web.sh`, which builds Next in standalone mode with the Linux arm64 Prisma engine, then deploys.

## Environments

| Env | Stack | Data on delete | Backups | Deploy |
|---|---|---|---|---|
| Local | — | — | — | `npm run dev` against local Postgres, plus the dev bucket and user pool |
| Dev | `MapApp-dev` | Destroyed | 1 day | `npm run deploy:dev` (later: CI on merge) |
| Prod | `MapApp-prod` | Kept: snapshot, bucket and user pool retained, deletion protection on | 7 days | `npm run deploy:prod` (later: CI on tag, with approval) |

## Tasks

### First deploy
- [ ] **Blocker: Lambda access.** The AWS account is new and on the Free plan. AWS places new accounts in a managed organization that limits them to their home region (us-east-2, which the stacks use). Lambda is also denied there, either because the account is still activating or because of a Free plan restriction (check the Lambda console in us-east-2). Lambda runs the app and also backs CDK helpers (bucket deployment, auto-delete, default security group lockdown), so the stack can't deploy until it's allowed
- [ ] Install the AWS CLI and set up an SSO profile (`aws configure sso`)
- [ ] `npx cdk bootstrap` in us-east-2 (the only region this account allows)
- [ ] `npm run deploy:account -- -c alertEmail=<email>` and confirm the budget subscription email
- [ ] `npm run deploy:dev`, then smoke-test `WebUrl` (it errors on database pages until plan 01 is done)

### CI/CD (GitHub Actions)
- [ ] An IAM OIDC provider for GitHub, plus a deploy role limited to this repo (as a small CDK stack), so no long-lived AWS keys are stored in GitHub
- [ ] On every PR: `npm ci`, lint, `tsc`, `next build`, and in `infra/`, `typecheck` + `cdk synth` (+ `cdk diff` posted as a PR comment)
- [ ] On merge to `main`: deploy dev, then migrate dev
- [ ] On a release tag: deploy prod (GitHub environment with required reviewers), then migrate prod
- [ ] Order of operations: run migrations **before** the deploy that depends on them, and keep migrations backward-compatible (add a column → deploy code → remove the old column later)

### Custom domain (decision 0, still open)
- [ ] Route 53 hosted zone (or external DNS)
- [ ] ACM certificates in us-east-1 (CloudFront requires that region; check the account allows ACM there) for `app.<domain>` and `cdn.<domain>`; add `domainNames` + `certificate` to both distributions
- [ ] Add the domain to Cognito callback URLs (`extraAppOrigins`) and S3 CORS origins (`uploadCorsOrigins`) in `infra/lib/config.ts`

### App fixes found while building infra
- [ ] `/` is prerendered at build time (`○` in `next build` output), so its map list is captured once at build. Plan 03 fixes this by reading the session; until then, `export const dynamic = "force-dynamic"`
- [ ] `next.config.ts`: remove the invalid `X-Frame-Options: ALLOWALL`, keep `frame-ancestors *`
- [ ] Embed caching: cache `/embed/*` at CloudFront for a short TTL (e.g. 60 s) with a dedicated cache behavior, so popular embeds don't wake Aurora on every view
- [ ] README says the API uses `PATCH`; the code uses `PUT`

## Done when
- [ ] Merging to `main` deploys dev with no manual steps
- [ ] Prod deploys from a tag after approval
- [ ] The full flow works on prod: sign up, upload, place pins, then embed on another site
