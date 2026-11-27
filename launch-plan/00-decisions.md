# 0. Decisions

Decided: **everything on AWS, defined with CDK**, partly to show AWS experience. The infrastructure code is in [`infra/`](../infra/README.md).

## Decided

| # | Area | Choice | Why |
|---|---|---|---|
| D1 | Hosting | Next.js standalone on **Lambda** (arm64) through Lambda Web Adapter, behind **CloudFront** | Serverless, ~$0 when idle, and no third-party Next.js adapter |
| D2 | Database | **Aurora PostgreSQL Serverless v2**, min 0 ACU, in an isolated VPC | Scales to zero, and gives real VPC/RDS design to show |
| D3 | Uploads | **S3** (private) + **CloudFront** on a separate domain, presigned PUTs | Free transfer up to CloudFront's 1 TB/month; the separate domain sandboxes SVGs |
| D4 | Accounts | **Cognito** user pool + hosted UI (Essentials tier) | AWS-native; $0 up to ~10k monthly active users |
| D5 | Sign-in methods | Email + password at launch, with verification through Cognito's built-in email | No other email provider needed. Google federation comes later. GitHub isn't OIDC-compliant, so it would need a proxy; skip it |
| D6 | Map visibility | Editor is owner-only; `/maps/[id]` and `/embed/[id]` are public by link | Map IDs are UUIDs, which can't be guessed |
| D7 | IaC | **AWS CDK** (TypeScript), one stack per stage | AWS-native (CloudFormation), and in the same language as the app |
| D8 | Existing local data | Start production empty | Nothing worth keeping |
| D9 | Network | Public / private / isolated subnets; outbound internet through a **NAT instance** (`t4g.nano`), plus a free S3 gateway endpoint | ~$7/month instead of ~$32+ for a NAT Gateway, while keeping a standard setup (runtime secrets, outbound API calls). The tradeoff is a single instance we're responsible for (see infra README) |

## Still open

- [ ] **Custom domain.** Until there is one, the app and uploads use `*.cloudfront.net` URLs. With a domain: ACM certificate in us-east-1 (CloudFront requirement; this account blocks most us-east-1 calls, so check ACM is allowed), `app.<domain>` and `cdn.<domain>`
- [ ] **Cognito email at launch.** The built-in sender is limited to ~50 emails/day. Fine for a portfolio; switch to SES (needs domain verification) if real users sign up
- [ ] **Budget limit** for the account stack (default $10/month; ~$15 leaves room for the NAT instance)
