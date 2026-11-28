# Phase 3: Launch

## Must have
- [ ] `npm audit`: 23 issues (1 critical). Upgrade `next` and `eslint-config-next` to the latest 16.x first
- [ ] Validate request bodies with `zod`
- [ ] Rate-limit sign-in and upload presigning (Better Auth's built-in limiter, plus Upstash Redis for uploads)
- [ ] Per-user quotas: maps, pins per map, total storage
- [ ] Security headers on app routes (CSP, HSTS, nosniff); embed routes keep `frame-ancestors *`
- [ ] Error tracking (Sentry) and Vercel spend limits
- [ ] Fix the existing lint error in `PinSidebar.tsx` (`react-hooks/set-state-in-effect`)
- [ ] Custom domain on Vercel; update OAuth callbacks and R2 CORS
- [ ] Favicon, page titles, Open Graph tags; remove create-next-app's leftover SVGs
- [ ] Privacy policy and terms (accounts store personal data), plus a contact email
- [ ] Neon: confirm point-in-time restore is on and test a restore once

## Launch day
- [ ] Full flow on the production domain from a clean browser: sign up → create map → upload → pins → embed
- [ ] Embed a map on an external page (e.g. CodePen) and check zoom, pan and tooltips on desktop and mobile
- [ ] Error tracking receives a test error

## After launch
- [ ] Orphaned-upload cleanup (Vercel Cron)
- [ ] Map visibility settings, team editing, paid plans
- [ ] Downscaled WebP versions of large backgrounds
- [ ] End-to-end tests (Playwright)
