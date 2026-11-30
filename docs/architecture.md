# Architecture

## System diagram

```mermaid
flowchart LR
    subgraph Browser
        UI[React UI<br/>editor, viewer, sign-in]
    end

    subgraph Vercel
        RSC[Server components<br/>pages read the DB directly]
        API[Route handlers<br/>/api/maps, /api/pins,<br/>/api/uploads, /api/auth]
        PX[proxy.ts<br/>sign-in redirects]
    end

    subgraph Neon
        DB[(PostgreSQL)]
    end

    subgraph Cloudflare
        R2[(R2 bucket)]
        CDN[cdn.pinscape.io]
    end

    UI -->|pages| PX --> RSC
    UI -->|JSON| API
    RSC -->|Prisma| DB
    API -->|Prisma| DB
    API -->|presign, read back, delete<br/>S3 API| R2
    UI -->|PUT file with presigned URL| R2
    UI -->|load images| CDN
    R2 --- CDN
```

The app is one Next.js project. There are no separate backend services: pages and API routes run as Vercel serverless functions, which talk to two managed services:
- **Neon** for the Postgres database
- **Cloudflare R2** for uploaded images

## Stack

| Layer | Choice | Role |
|---|---|---|
| Framework | Next.js 16, App Router, React 19 | Pages, API routes, server/client split |
| Language | TypeScript (strict) | End to end, including Prisma's generated types |
| Styling | Tailwind CSS 4 | Utility classes; theme colours are CSS variables (zinc + blue) |
| UI components | shadcn/ui (Radix), Lucide, Sonner | Accessible dialogs, menus, popovers, form fields, toasts |
| Theming | `next-themes` | Dark by default, light / system optional; embeds always dark |
| Component workshop | Storybook 10 (`@storybook/nextjs-vite`) | Stories for every app component, with a11y checks |
| Map rendering | SVG + `d3-zoom`, `d3-selection`, `d3-transition` | Zoom/pan with smooth transitions |
| Database | PostgreSQL on Neon, Prisma 5 | Data access, migrations |
| Storage | Cloudflare R2 via `@aws-sdk/client-s3` | R2 speaks the S3 API |
| Auth | Better Auth (Prisma adapter) | Sessions, email + password, OAuth providers |
| Image metadata | `image-size` | Reads pixel dimensions from uploaded files |
| Hosting | Vercel | Git-based deploys, preview per branch |

## Rendering model

The App Router splits work between server and client:

| Kind | Where it runs | Examples |
|---|---|---|
| **Server components** | On Vercel, per request | Home page (your maps), map preview, editor page, embed page, sign-in page. They query Prisma directly and check the session, so there's no client-side loading step and nothing leaks before auth. |
| **Client components** (`"use client"`) | In the browser | `MapEditor`, `EditorCanvas`, `ViewerCanvas`, uploaders, sign-in form, user menu. Anything with state, pointer events or D3. |
| **Route handlers** | On Vercel | `src/app/api/**/route.ts`: JSON endpoints the client components call for writes. |

A server page loads a map with its pins, converts the result to a plain `MapData` object (dates turned into strings), and passes it to a client component as props.

## Code layout

```
src/
  app/
    page.tsx                    Home: landing page, or the signed-in user's maps
    sign-in/page.tsx            Sign in / sign up
    maps/new/page.tsx           Create a map (upload + title)
    maps/[id]/page.tsx          Public preview + embed code (Edit button for the owner)
    maps/[id]/edit/page.tsx     Editor (owner only)
    embed/[id]/                 Bare, iframe-friendly viewer
    api/
      auth/[...all]/            Better Auth endpoints
      maps/, maps/[id]/         Map list/create, get/rename/delete
      pins/                     Pin create/update/delete
      uploads/presign/          Step 1 of an upload
      uploads/complete/         Step 3 of an upload
      uploads/local/[...key]/   Local-dev stand-in for R2
  components/
    editor/                     MapEditor, EditorCanvas, PinMarker, PinSidebar, PinListPanel,
                                PinSizePopover, uploaders, IconGallery
    viewer/                     MapViewer, ViewerCanvas, PinDot, PinOverlay, Tooltip
    auth/                       SignInForm, UserMenu
    common/                     AppHeader, MapCard, EmbedCodeBox, DeleteMapDialog, ThemeToggle,
                                ZoomControls, ColorSwatchPicker, PasswordInput, PinGraphic
    ui/                         shadcn/ui primitives (generated, see components.json)
    providers.tsx               Theme, tooltip and toast providers
    **/*.stories.tsx            Storybook stories, next to each component
  stories/                      Storybook fixtures and decorators
  hooks/
    useD3Zoom.ts                Attaches d3-zoom; exposes zoomIn/out, reset, pan, centerOn
    usePinDrag.ts               Pointer-capture dragging in content coordinates
  lib/
    prisma.ts                   Prisma client singleton
    auth.ts, auth-client.ts     Better Auth server config and browser client
    authz.ts                    getCurrentUser, findOwnedMap, findOwnedPin
    apple.ts                    Signs Sign in with Apple's client secret
    storage.ts                  R2 / local storage driver
    uploads.ts                  Upload rules, file checks, image dimensions
    assets.ts                   Asset lookups and cleanup
    uploadAsset.ts              Browser upload helper with progress
  proxy.ts                      Redirects signed-out visitors from editor pages
prisma/
  schema.prisma, migrations/

.storybook/                     Storybook config: global CSS, dark/light switch
launch-plan/                    The phased plan used to take the app to production
```

## Environments

| | Local | Vercel preview | Vercel production |
|---|---|---|---|
| Trigger | `npm run dev` | Push to any branch | Push to `main` |
| Database | Local Postgres | Neon | Neon |
| Uploads | `.uploads/` on disk (or the dev R2 bucket) | `map-assets-dev` bucket (r2.dev URL) | `map-assets` bucket via `cdn.pinscape.io` |
| Access | localhost | Behind Vercel sign-in | Public at `www.pinscape.io` |

Every Vercel build runs `prisma migrate deploy` before `next build`, so schema changes ship with the code that needs them.
