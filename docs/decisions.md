# Design decisions

The choices behind Pinscape, what each one traded away, and one path that was built and then deliberately not taken.

## SVG + d3-zoom instead of a map library

Leaflet, Mapbox and MapLibre are built around latitude/longitude and tiled basemaps. Pinscape's "map" is a single arbitrary image, so a plain SVG whose `viewBox` equals the image size is a closer fit: one coordinate system, crisp vector pins at any zoom, and no tiles to generate. `d3-zoom` supplies well-tested zoom and pan (mouse wheel, trackpad pinch, touch, drag, and animated transitions) without pulling in all of D3.

**Trade-off:** very large raster images are loaded whole rather than tiled. That's fine up to the 20 MB upload limit; deep-zoom tiling would be the next step for gigapixel images.

## Percent coordinates for pins

Pins store `xPercent` / `yPercent` instead of pixels, so positions are independent of display size and image resolution (see [How it works](how-it-works.md#2-pins-are-stored-as-percentages)). The cost is a conversion on render, which is one multiply per pin.

## D3 owns the zoom transform, React owns everything else

Letting React re-render on every zoom frame would be slow and would fight D3's internal state. So D3 writes the `transform` of one `<g>` directly, and React never touches that attribute. This boundary is documented in the code and in the project's agent notes, because it's the easiest thing to break.

## Browser → storage uploads (presigned URLs)

The first version posted files to an API route that wrote them to `public/uploads/`. Testing a production build surfaced three problems:
1. Vercel has no persistent disk.
2. Its request bodies are limited to ~4.5 MB, while backgrounds can be 20 MB.
3. Next's production server doesn't serve files added to `public/` after startup, so new uploads returned 404 even locally.

Presigned uploads fix all three: the browser sends the file straight to R2, and the server only signs the upload and validates it afterwards. A local storage driver keeps the same flow working offline.

## Cloudflare R2 over S3

R2 speaks the S3 API, so the code uses the standard AWS SDK and could move to S3 by changing configuration. The deciding factor is **egress**: every visitor to every site that embeds a map downloads its background image. R2 doesn't charge for that bandwidth, while S3 (without a CDN in front) does.

## Postgres on Neon, via Prisma

The prototype used SQLite, which needs a persistent file. Serverless functions don't have one. Neon is serverless Postgres with a free tier, a Vercel integration that sets the connection strings, and scale-to-zero. Prisma stayed as the ORM. The SQLite migration history was replaced by one Postgres baseline, since there was no production data yet.

## Better Auth over a hosted auth service

Better Auth keeps users in the app's own Postgres, costs nothing per user, and supports email/password plus OAuth through configuration. Sign-in methods are switched on by environment variables, so Google and Apple can be added later without code changes. Hosted options (Clerk, Auth0) are faster to start with but add per-user pricing and an external dependency for core data.

For launch, third-party sign-in was deferred in favor of email + password, accepting the known gaps (no email verification or password reset yet).

## Vercel over AWS: the road not taken

An AWS deployment was designed and built first, and it's preserved on the [`infra/aws-cdk`](https://github.com/slangberg/pinscape/tree/infra/aws-cdk) branch. It's infrastructure-as-code with the **AWS CDK** (TypeScript):

```mermaid
flowchart LR
    CF[CloudFront] -->|/_next/static| S3a[(S3 assets)]
    CF -->|everything else| L[Lambda<br/>Next.js standalone<br/>via Lambda Web Adapter]
    subgraph VPC
        L --> A[(Aurora Postgres<br/>Serverless v2, scales to 0)]
        L --> NAT[NAT instance<br/>t4g.nano]
    end
    L --> S3u[(S3 uploads)]
    CDN[CloudFront uploads CDN] --> S3u
    COG[Cognito]
```

Highlights of that design:
- **Three-tier VPC** (public / private / isolated subnets), with Aurora unreachable from the internet.
- **A NAT instance instead of a managed NAT Gateway,** about $7/month instead of $32+, with the trade-offs documented.
- **Aurora Serverless v2 scaling to zero ACU,** with migrations applied through the RDS Data API, so no bastion host is needed.
- **The database secret read from Secrets Manager at Lambda cold start,** least-privilege IAM, and a separate CloudFront domain that sandboxes user uploads.
- **An AWS Budget alarm.**

It was set aside for two reasons. The AWS account available had organization policies that blocked Lambda. And the goal shifted from showcasing infrastructure to **shipping the product**, where Vercel, Neon and R2 remove almost all operational work. The app-level design (presigned uploads, the `Asset` table, ownership checks, the separate upload origin) carried over unchanged.

## shadcn/ui for the interface

The first UI used a few hand-written Tailwind components. As the editor grew (menus, dialogs, popovers, sliders, toasts) they were replaced with **shadcn/ui**, which copies Radix-based components into the repo (`src/components/ui/`) instead of adding a component library dependency. That gives accessible keyboard and focus behaviour for free while keeping full control of the markup and styles. Colours are CSS variables, so the app defaults to dark and can switch to light without touching components. **Storybook** documents each app component with sample data, so UI work doesn't need a database or uploads.

**Trade-off:** generated components are owned code, so upgrades are manual (re-run `shadcn add`), and the app now ships Radix's runtime.

## Phased launch plan

The move from prototype to production followed a written plan ([launch-plan/](../launch-plan/README.md)):
- **Phase 0:** accounts and services
- **Phase 1:** make it run on serverless (Postgres, R2, build fixes)
- **Phase 2:** accounts and authorization
- **Phase 3:** hardening

Each phase ended with something deployable and verified.
