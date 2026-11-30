# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

We are building the app described in the @spec.md file. Read that file for general architectural tasks or to double check the exact database structure, tech stack or application architecture 


Keep your replies extremely concise and focus on the key information. No unnseary fluff, no long code snippets 

## Commands

```bash
npm run dev          # start dev server (http://localhost:3001)
npm run build        # production build + type check
npm run lint         # ESLint
npm run storybook    # component workshop (http://localhost:6006)

npx prisma migrate dev --name <name>   # create + apply a DB migration
npx prisma generate                    # regenerate Prisma client after schema changes
npx prisma studio                      # GUI to browse/edit the Postgres database
```

> Postgres is required locally (Homebrew `postgresql@17`, database `svgmap`; see `.env.example`). Prisma is pinned to v5. Deployment target: Vercel + Neon + Cloudflare R2 (see `launch-plan/`).

## Architecture

This is a Next.js 16 App Router app (TypeScript, Tailwind CSS) for building embeddable interactive SVG infographic maps.

### Data flow

1. User uploads a background image: `POST /api/uploads/presign` → browser PUTs the file to storage (R2, or `.uploads/` locally) → `POST /api/uploads/complete` validates it, captures dimensions via `image-size` on the `Asset`, and `POST /api/maps` copies them onto the `Map`.
2. User clicks the editor canvas to place pins → `POST /api/pins` → stored as `xPercent`/`yPercent` (0–100) so positions are resolution-independent.
3. The viewer renders the map as an SVG with `viewBox="0 0 {backgroundWidth} {backgroundHeight}"`. Pins are translated to absolute SVG coordinates at render time: `svgX = (xPercent / 100) * backgroundWidth`.
4. Maps are shared via `/embed/[id]`, which uses its own bare layout (no nav) and sets `Content-Security-Policy: frame-ancestors *` via `next.config.ts`.

### D3 zoom boundary

`useD3Zoom` (`src/hooks/useD3Zoom.ts`) attaches `d3-zoom` to the `<svg>` element and writes the pan/zoom transform directly to `<g id="zoom-group">` via a DOM mutation. **React never manages the `transform` attribute on `#zoom-group`** — doing so would fight D3 and break zoom state. All pins and the background image are children of `#zoom-group`, so they inherit the transform for free.

### UI components

- `src/components/ui/` is **shadcn/ui** (Radix base, `components.json`); add with `npx shadcn@latest add <name>`, don't hand-edit unless needed.
- App-level shared components live in `src/components/common/`; feature components in `editor/`, `viewer/`, `auth/`.
- Theme tokens are in `src/app/globals.css` (zinc + blue). Dark is the default via `next-themes` (`src/components/providers.tsx`); embeds are always dark.
- Every new component gets a `*.stories.tsx` next to it; shared fixtures/decorators are in `src/stories/`.

### Server vs client rendering

- `/embed/[id]/page.tsx` and `/maps/[id]/page.tsx` and `/maps/[id]/edit/page.tsx` are **Server Components** that query Prisma directly and pass serialized `MapData` as props to client components.
- When serializing Prisma results to `MapData`, `createdAt`/`updatedAt` on pins are stripped (they're `DateTime` objects not needed client-side).
- All interactive components (`MapEditor`, `MapViewer`, `ViewerCanvas`, hooks) are `"use client"`.

### Pin icons

A pin has at most one icon, either a custom upload or a gallery icon (the API rejects both at once; setting one clears the other). Both are drawn by `src/components/common/PinGraphic.tsx` inside the SVG coordinate system, so they scale with zoom automatically.

- **Custom upload** (`iconUrl`): SVG uploaded with kind `icon` (SVGs with scripts or event handlers are rejected), drawn as `<image href={iconUrl} x={-16} y={-32} width={32} height={32}>`. Keeps its own colours; the pin colour doesn't affect it.
- **Gallery icon** (`iconName`, e.g. `"filled/park"`): from `@material-design-icons/svg`. `scripts/build-icon-index.mjs` (postinstall) generates `src/generated/icons/<style>.json` (gitignored). The server looks the name up (`src/lib/iconBodies.ts`) and passes the markup to the client as `pin.iconBody`; it's drawn inline with `fill="currentColor"` and `color: pin.color`, centred on the pin point, so changing the pin colour recolours it. Nothing is uploaded; names are validated against the bundled set, never user-supplied markup.

### Tooltip positioning

Tooltips are HTML `<div>` elements positioned absolutely over the viewer container. On pin click, `svgElement.getScreenCTM()` converts the pin's SVG coordinates to screen coordinates, then the container's `getBoundingClientRect()` is subtracted to get container-relative position.

### File uploads

`src/lib/storage.ts` stores files in Cloudflare R2 when the `R2_*` env vars are set, and in `.uploads/` (served by `/api/uploads/local/[...key]`) otherwise; the local driver refuses to run on Vercel. Every upload is an `Asset` row (`pending` → `ready`). Maps and pins only accept URLs of `ready` assets (`src/lib/assets.ts`), and files are deleted when no map or pin references them.

### Accounts and authorization

Better Auth (`src/lib/auth.ts`) with sign-in methods enabled by env vars: email + password (`AUTH_EMAIL_PASSWORD=true`, the only one in use) and Google/Apple (code ready, not configured). Apple's client secret is a JWT signed from the `.p8` key at startup (`src/lib/apple.ts`). **Every API route and editor page must check ownership with `src/lib/authz.ts`** (`getCurrentUser`, `findOwnedMap`, `findOwnedPin`); other users' maps/pins return 404. `src/proxy.ts` only does convenience redirects. `/maps/[id]`, `/embed/[id]` and `GET /api/maps/[id]` are public by link. Maps and pins may only use the same user's `ready` assets (`findReadyAsset(url, kind, userId)`).
