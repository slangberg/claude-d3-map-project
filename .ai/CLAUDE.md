# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

We are building the app described in the @spec.md file. Read that file for general architectural tasks or to double check the exact database structure, tech stack or application architecture 


Keep your replies extremely concise and focus on the key information. No unnseary fluff, no long code snippets 

## Commands

```bash
npm run dev          # start dev server (http://localhost:3000)
npm run build        # production build + type check
npm run lint         # ESLint

npx prisma migrate dev --name <name>   # create + apply a DB migration
npx prisma generate                    # regenerate Prisma client after schema changes
npx prisma studio                      # GUI to browse/edit the SQLite database
```

> Node.js 20.12.2 is in use. Prisma is pinned to v5 because Prisma v7 requires Node.js 20.19+. Do not upgrade Prisma without upgrading Node first.

## Architecture

This is a Next.js 16 App Router app (TypeScript, Tailwind CSS) for building embeddable interactive SVG infographic maps.

### Data flow

1. User uploads a background image → `POST /api/upload/background` → saved to `public/uploads/backgrounds/`, dimensions captured via `image-size` and stored on the `Map` record.
2. User clicks the editor canvas to place pins → `POST /api/pins` → stored as `xPercent`/`yPercent` (0–100) so positions are resolution-independent.
3. The viewer renders the map as an SVG with `viewBox="0 0 {backgroundWidth} {backgroundHeight}"`. Pins are translated to absolute SVG coordinates at render time: `svgX = (xPercent / 100) * backgroundWidth`.
4. Maps are shared via `/embed/[id]`, which uses its own bare layout (no nav) and sets `X-Frame-Options: ALLOWALL` via `next.config.ts`.

### D3 zoom boundary

`useD3Zoom` (`src/hooks/useD3Zoom.ts`) attaches `d3-zoom` to the `<svg>` element and writes the pan/zoom transform directly to `<g id="zoom-group">` via a DOM mutation. **React never manages the `transform` attribute on `#zoom-group`** — doing so would fight D3 and break zoom state. All pins and the background image are children of `#zoom-group`, so they inherit the transform for free.

### Server vs client rendering

- `/embed/[id]/page.tsx` and `/maps/[id]/page.tsx` and `/maps/[id]/edit/page.tsx` are **Server Components** that query Prisma directly and pass serialized `MapData` as props to client components.
- When serializing Prisma results to `MapData`, `createdAt`/`updatedAt` on pins are stripped (they're `DateTime` objects not needed client-side).
- All interactive components (`MapEditor`, `MapViewer`, `ViewerCanvas`, hooks) are `"use client"`.

### Pin icon upload

Custom pin icons must be SVG (`/api/upload/icon`). They are rendered as `<image href={iconUrl} x={-16} y={-32} width={32} height={32}>` inside the SVG coordinate system, so they scale with zoom automatically.

### Tooltip positioning

Tooltips are HTML `<div>` elements positioned absolutely over the viewer container. On pin click, `svgElement.getScreenCTM()` converts the pin's SVG coordinates to screen coordinates, then the container's `getBoundingClientRect()` is subtracted to get container-relative position.

### File uploads in production

`src/lib/uploadFile.ts` writes to `public/uploads/`. To use object storage in production, replace the `writeFile` call in that file with an S3/R2 SDK call — the returned URL string is the only thing the rest of the app uses.
