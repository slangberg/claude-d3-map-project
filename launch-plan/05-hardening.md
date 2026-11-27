# 5. Hardening & Launch Checklist

What has to be true before a public launch, and what can wait. Server code has outbound internet through the NAT instance (decision D9), so third-party services work. Make sure the NAT instance is monitored, though, because it's a single point of failure for that traffic.

## Must have before launch

### Security
- [ ] `npm audit`: fix the 23 reported issues (1 critical). Start by upgrading `next` to the latest 16.x patch, along with `eslint-config-next`
- [ ] Validate every API request body with `zod`. Today the routes trust the body's shape (e.g. `PUT /api/pins` spreads it)
- [ ] **Lock the Lambda function URL to CloudFront.** Today it's public (`authType: NONE`). Options: CloudFront adds a secret header that `src/proxy.ts` checks, or switch to origin access control with `AWS_IAM` auth, which requires clients to send `x-amz-content-sha256` on POST/PUT
- [ ] **AWS WAF** on the app distribution: AWS managed common rules, plus a rate-based rule on `/api/*` (~$6+/month, or skip for a portfolio and rely on Cognito's built-in sign-in protection)
- [ ] Security headers on app routes (CSP, HSTS, nosniff, Referrer-Policy) through a CloudFront response headers policy, with embed routes keeping `frame-ancestors *`
- [ ] Confirm pin tooltip `content` is rendered as text, not HTML
- [ ] All the authorization tests from plan 03 pass
- [ ] Fix the existing lint error: `react-hooks/set-state-in-effect` in `PinSidebar.tsx`

### Abuse & cost limits
- [ ] Per-user quotas: maximum maps, pins per map, total storage (e.g. 50 maps, 500 pins, 500 MB), enforced in the API
- [ ] Lambda reserved concurrency (e.g. 20) to cap both cost and database connections
- [ ] ✅ Budget alerts (`MapApp-Account` stack), once deployed
- [ ] Orphaned-upload cleanup job (plan 02)

### Reliability & monitoring
- [ ] CloudWatch alarms (in CDK): Lambda errors, p95 duration, throttles, 5xx error rate on CloudFront → SNS → email
- [ ] Structured JSON logs from the server, with a CloudWatch Logs Insights saved query for errors
- [ ] Error tracking on client and server (e.g. Sentry for Next.js)
- [ ] NAT instance: a CloudWatch alarm on `StatusCheckFailed_System` with the EC2 recover action, plus an alarm on CPU credit balance
- [ ] ✅ Aurora backups (7 days in prod). Do one test restore to a new cluster
- [ ] S3 versioning on the prod uploads bucket, if losing uploads would be unacceptable
- [ ] Route 53 health check or an external uptime check on `/` and a known `/embed/<id>`

### Product basics
- [ ] Error, 404 and empty states for every page (missing map, expired session, failed upload, database resuming)
- [ ] Upload progress bar (plan 02)
- [ ] Favicon, page titles and Open Graph tags; remove create-next-app's leftover SVGs in `public/`
- [ ] Privacy policy and terms of service, required because accounts store personal data
- [ ] A contact or support email

## Nice to have after launch
- [ ] Google sign-in (Cognito federation)
- [ ] Map visibility settings (`public` / `unlisted` / `private`)
- [ ] Downscaled WebP versions of large backgrounds (an S3 event → Lambda with `sharp`) for faster embeds
- [ ] Embed view analytics (CloudFront standard logs → Athena)
- [ ] Shared editing for teams
- [ ] Paid plans (Stripe)
- [ ] If traffic grows: switch the NAT instance to a managed NAT Gateway (one setting in `network.ts`) for high availability
- [ ] End-to-end tests (Playwright) for create, edit and embed

## Launch day
- [ ] `cdk diff MapApp-prod` reviewed; prod deployed and migrated
- [ ] Do the full flow on the prod URL from a clean browser
- [ ] Embed a map on an external test page (e.g. CodePen) and check zoom, pan and tooltips on desktop and mobile
- [ ] Trigger a test error and confirm an alarm email arrives
