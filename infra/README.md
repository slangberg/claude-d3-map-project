# Infrastructure (AWS CDK)

All of SVG Map Builder's AWS infrastructure as TypeScript CDK. One stack per stage (`MapApp-dev`, `MapApp-prod`), plus an optional account-wide stack for billing alerts.

## Architecture

```
                         ┌──────────── CloudFront (app) ─────────────┐
 Browser ───────────────▶│ /_next/static/*  → S3 assets bucket       │
   │                     │ /_config/*       → S3 (runtime.json)      │
   │                     │ /*               → Lambda function URL    │
   │                     └──────────────────────────┬────────────────┘
   │                                                │
   │       ┌──────────────── VPC (2 AZs) ───────────┼──────────────────────┐
   │       │ public    NAT instance (t4g.nano) ◀────┼──┐  → internet       │
   │       │                                        ▼  │                   │
   │       │ private   Lambda: Next.js standalone server ─▶ Secrets Manager│
   │       │           via Lambda Web Adapter (arm64)     Cognito JWKS     │
   │       │              │                  │                             │
   │       │              ▼ 5432             ▼ S3 gateway endpoint (free)  │
   │       │ isolated  Aurora PostgreSQL     │                             │
   │       │           Serverless v2 (0–N ACU)                             │
   │       └─────────────────────────────────┼─────────────────────────────┘
   │                                         ▼
   ├── presigned PUT ─────────────────▶ S3 uploads bucket
   ├── GET images ──▶ CloudFront (uploads CDN, sandboxing CSP)
   └── sign-in (OAuth code + PKCE) ───▶ Cognito hosted UI
```

| Construct | File | What it creates |
|---|---|---|
| `Network` | `lib/constructs/network.ts` | VPC with public, private and isolated subnets in 2 AZs; a NAT instance; an S3 gateway endpoint; the app security group |
| `Database` | `lib/constructs/database.ts` | Aurora PostgreSQL 16 Serverless v2 (min 0 ACU), a generated secret, and the Data API |
| `Uploads` | `lib/constructs/uploads.ts` | Private S3 bucket, plus a CloudFront distribution on its own domain with a sandboxing CSP |
| `Auth` | `lib/constructs/auth.ts` | Cognito user pool, hosted UI domain, public web client |
| `WebApp` | `lib/constructs/web-app.ts` | Lambda (Next.js), function URL, S3 bucket for assets, CloudFront with 3 behaviors, and a host-forwarding function |
| `AccountStack` | `lib/account-stack.ts` | AWS Budget with email alerts at 80% actual and 100% forecast spend |

The Lambda starts through `runtime/start.cjs`, which reads the database secret and then starts Next's `server.js`.

## Design decisions

- **Three subnet tiers.** The NAT instance sits in public subnets, the Lambda in private subnets that have outbound internet through it, and Aurora in isolated subnets with no internet route at all. The database security group accepts only the app's security group on port 5432.
- **NAT instance instead of a NAT Gateway.** A managed NAT Gateway costs ~$32+/month per AZ before data. A `t4g.nano` NAT instance (CDK's `NatProvider.instanceV2`) costs ~$3/month plus ~$3.60 for its public IPv4. The tradeoffs:
  - **It's a single instance in one AZ, and we're responsible for it.** If it stops, the Lambda can't reach Secrets Manager (on cold start) or the Cognito keys. Aurora and S3 keep working.
  - **CPU credits are set to standard**, so heavy traffic gets slower rather than billing for burst CPU. That's fine at this scale; upgrade to `t4g.micro` or a NAT Gateway if traffic grows.
  - **The image is "latest Amazon Linux 2023"**, resolved at deploy time. A deploy after a new AMI is released replaces the instance, causing ~1–2 minutes without outbound internet.
- **The S3 gateway endpoint is kept.** It's free, and upload traffic skips the NAT instance.
- **DB credentials are read at runtime.** `start.cjs` fetches the secret from Secrets Manager on each cold start. Only the secret's ARN is in the Lambda config, and the IAM role can read only that one secret. Password rotation can be added later.
- **Migrations go through the Data API** (`scripts/migrate.ts`), over HTTPS + IAM from your laptop or CI, with no bastion host. The alternative is a migration Lambda in the private subnets running `prisma migrate deploy`.
- **Aurora scales to zero.** It pauses after 5 idle minutes, and the first request after that takes ~15 s. The Lambda timeout is 30 s to cover it.
- **Uploads use a separate CloudFront domain**, so a malicious SVG opened directly can't touch the app's cookies.
- **Lambda Web Adapter, not OpenNext.** Next's own standalone server runs unchanged, so there's no third-party Next.js adapter to keep in step with Next releases.
- **Single stack per stage.** The Cognito callback URLs need the CloudFront domain. Values the browser needs that would create a dependency cycle (the client ID) go out through `/_config/runtime.json`.
- **AZs are pinned in `lib/config.ts`,** so `cdk synth` needs no AWS lookups and gives the same template for anyone who runs it.

## Cost (approximate, low traffic, us-east-2)

| Item | Monthly |
|---|---|
| NAT instance (`t4g.nano`) + public IPv4 | ~$6.70 |
| Aurora Serverless v2, mostly paused + storage | ~$1–5 |
| Lambda, CloudFront, S3 | ~$0–1 (mostly free tier) |
| Cognito Essentials | $0 up to ~10k monthly active users |
| Secrets Manager secret | $0.40 + $0.05 per 10k API calls |
| **Total** | **~$8–13** |

## Prerequisites

1. An AWS account, with the AWS CLI installed (`brew install awscli`)
2. Credentials: preferably `aws configure sso`, then `export AWS_PROFILE=<profile>`. Make sure the account is the one you intend to deploy to (`aws sts get-caller-identity`)
3. Bootstrap CDK once per account and region:

```bash
cd infra && npx cdk bootstrap
```

## Deploy

```bash
cd infra && npm install
```

```bash
npm run deploy:account -- -c alertEmail=<your email> -c budgetUsd=15
```

```bash
npm run deploy:dev
```

```bash
npm run migrate:dev
```

`deploy:dev` builds the app (`scripts/build-web.sh`) and deploys `MapApp-dev`. The stack outputs list the app URL, uploads CDN, Cognito IDs and database ARNs. Use `deploy:prod` and `migrate:prod` for production, which keeps its data when the stack is deleted, and has deletion protection and 7-day backups.

Tear down dev, which deletes all dev data:

```bash
npm run destroy:dev
```

## Other commands

| Command | What it does |
|---|---|
| `npm run synth` | Synthesizes CloudFormation into `cdk.out/` |
| `npm run diff` | Shows what a deploy would change |
| `npm run typecheck` | Type-checks the CDK code |
| `npm run build:web` | Builds only the Lambda bundle into `.build/web/` |

Run queries against Aurora through the Data API:

```bash
aws rds-data execute-statement --resource-arn <DbClusterArn> --secret-arn <DbSecretArn> --database mapapp --sql 'select count(*) from "Map"'
```

## App changes needed before the deployed app works

The infrastructure is ready, but the app code still targets local SQLite and disk:

1. **Postgres:** switch `prisma/schema.prisma` to `postgresql` and re-baseline the migrations ([launch-plan/01-database.md](../launch-plan/01-database.md)). `build-web.sh` warns until this is done. `DATABASE_URL` is set by `start.cjs` in Lambda, and by `.env` locally.
2. **S3 uploads:** presign and complete routes using `UPLOADS_BUCKET` and `ASSET_PUBLIC_BASE_URL` ([02-bucket-storage.md](../launch-plan/02-bucket-storage.md)).
3. **Cognito:** browser sign-in using `/_config/runtime.json`, and server verification with `aws-jwt-verify` and `COGNITO_USER_POOL_ID` ([03-accounts-auth.md](../launch-plan/03-accounts-auth.md)).
4. **Dynamic home page:** `/` is currently prerendered at build time, so its map list never updates. It becomes dynamic once it reads the session; until then, add `export const dynamic = "force-dynamic"`.

## Not included yet

- Custom domains: needs ACM certificates in us-east-1 (a CloudFront requirement, so check the account allows ACM there) and Route 53 or external DNS records
- Google sign-in through Cognito federation, which needs a Google OAuth client secret
- A scheduled job for cleaning up orphaned uploads
- CI/CD (GitHub Actions with OIDC deploy role)
- CloudWatch alarms for Lambda errors and duration, plus a status-check alarm with auto-recovery on the NAT instance
- Locking the Lambda function URL so it only accepts traffic from CloudFront
