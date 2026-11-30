# Pinscape documentation

Pinscape turns any image into an interactive map. Upload a picture, such as a floor plan, campus map, trail map or fantasy world, drop annotated pins on it, and embed the result on any website with one line of HTML. Visitors can zoom, pan and click pins for details.

**Live:** https://www.pinscape.io

```mermaid
flowchart LR
    U[Author] -->|upload image, place pins| P[Pinscape editor]
    P -->|copy one line| E["&lt;iframe src=…/embed/id&gt;"]
    E --> S[Any website]
    V[Visitor] -->|zoom, pan, click pins| S
```

## Contents

| Doc | What it covers |
|---|---|
| [Overview](overview.md) | What the app does, who it's for, and a walkthrough of the user journey |
| [Architecture](architecture.md) | The stack, how the pieces are hosted, and how the code is organized |
| [How it works](how-it-works.md) | The interesting mechanics: coordinates, zoom and pan, tooltips, uploads, sign-in, embedding |
| [Data model](data-model.md) | Tables, relationships, and the lifecycle of an uploaded file |
| [Security](security.md) | Authorization, upload validation, SVG sandboxing, secrets |
| [Design decisions](decisions.md) | The trade-offs behind the stack, including an AWS version that was built and set aside |
| [Development](development.md) | Running it locally, environment variables, deploying, known limitations |

## At a glance

| | |
|---|---|
| Framework | Next.js 16 (App Router, React 19, TypeScript) |
| UI | [shadcn/ui](https://ui.shadcn.com) + Tailwind CSS 4, dark by default; [Storybook](https://storybook.js.org) for components |
| Rendering | SVG, with [d3-zoom](https://d3js.org/d3-zoom) for zoom and pan |
| Database | PostgreSQL ([Neon](https://neon.tech)) via Prisma |
| File storage | [Cloudflare R2](https://developers.cloudflare.com/r2/) with presigned uploads |
| Accounts | [Better Auth](https://www.better-auth.com) (email + password; Google and Apple ready) |
| Hosting | [Vercel](https://vercel.com) |
