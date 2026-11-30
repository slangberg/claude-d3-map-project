# Pinscape

A Next.js web application for creating and embedding interactive SVG infographic maps. Upload a background image, place annotated pins on it, and share the result as an embeddable iframe.

**Live:** https://www.pinscape.io · **Docs:** [how it's built and how it works](docs/README.md)

## Features

- Upload any image as a map background
- Click to place pins at precise percentage-based positions (resolution-independent)
- Add a title, rich text content, and a custom SVG icon to each pin
- Pan and zoom the map via D3-powered interactions
- Click a pin to open a tooltip with its details
- Copy a one-line `<iframe>` embed code to drop the map into any website
- Accounts (email + password; Google and Apple sign-in ready to switch on); each user edits only their own maps, while map pages and embeds stay public by link
- Uploads go straight from the browser to object storage (Cloudflare R2), with a local disk fallback for development

## Tech Stack

| Layer | Technology |
|---|---|
| Framework | Next.js 16 (App Router, TypeScript) |
| Styling | Tailwind CSS |
| Database | PostgreSQL via Prisma v5 (Neon in production) |
| Zoom/Pan | d3-zoom |
| File storage | Cloudflare R2 (S3 API, presigned uploads) |
| Image dimensions | image-size |
| Auth | Better Auth (Prisma adapter) |
| Hosting | Vercel |

## Project Structure

```
src/
  app/
    page.tsx                   # Home — lists all maps
    maps/
      new/page.tsx             # Create a new map
      [id]/page.tsx            # View a map (read-only)
      [id]/edit/page.tsx       # Edit a map
    embed/
      [id]/page.tsx            # Embeddable viewer (bare layout, no nav)
    api/
      maps/route.ts            # GET all maps, POST create map
      maps/[id]/route.ts       # GET, PUT, DELETE a single map
      pins/route.ts            # POST create pin, PUT update pin, DELETE pin
      uploads/presign/         # POST: validate an upload, return a presigned PUT URL
      uploads/complete/        # POST: read the file back, validate it, mark it ready
      uploads/local/[...key]/  # Local-dev stand-in for R2 (PUT + GET)

  components/
    editor/
      MapEditor.tsx            # Top-level editor shell
      EditorCanvas.tsx         # SVG canvas with D3 zoom, click-to-place pins
      PinMarker.tsx            # Draggable pin marker in the editor
      PinSidebar.tsx           # Form to edit a selected pin's details
      PinListPanel.tsx         # Ordered list of all pins on the map
      BackgroundUploader.tsx   # Background image upload control
      IconUploader.tsx         # Pin icon control: gallery, upload, remove
      IconGallery.tsx          # Searchable Material icon gallery
    viewer/
      MapViewer.tsx            # Top-level viewer shell
      ViewerCanvas.tsx         # SVG canvas with D3 zoom (read-only)
      PinDot.tsx               # Rendered pin dot inside the SVG
      PinOverlay.tsx           # Clickable hit-target layer over each pin
      Tooltip.tsx              # HTML tooltip positioned over a clicked pin
    ui/
      Button.tsx
      Input.tsx
      Textarea.tsx
      MapCard.tsx              # Card shown on the home page map list
      EmbedCodeBox.tsx         # Displays and copies the iframe embed snippet

  hooks/
    useD3Zoom.ts               # Attaches d3-zoom to an SVG element
    usePinDrag.ts              # Drag-to-reposition pin logic

  lib/
    prisma.ts                  # Prisma client singleton
    storage.ts                 # R2 (S3 API) or local-disk storage: presign, read, delete, public URLs
    uploads.ts                 # Upload rules, file-type checks, SVG safety checks, image dimensions
    assets.ts                  # Asset lookups and cleanup of files no map or pin uses
    uploadAsset.ts             # Browser helper: presign → PUT → complete, with progress

  types/
    index.ts                   # Shared TypeScript types (MapData, PinData, etc.)

prisma/
  schema.prisma                # Database schema
  migrations/                  # Migration history (Postgres)

launch-plan/                   # Step-by-step plan for going live (Vercel + Neon + R2)
```

## Data Model

**Map**
- `id` — UUID
- `title` — display name
- `backgroundUrl` — path to the uploaded image
- `backgroundWidth` / `backgroundHeight` — captured at upload time, used to set the SVG `viewBox`
- `createdAt` / `updatedAt`

**Pin**
- `id` — UUID
- `mapId` — foreign key → Map (cascade delete)
- `xPercent` / `yPercent` — position as 0–100% of the background dimensions
- `title` / `content` — label and body shown in the tooltip
- `iconUrl` — optional custom SVG icon (keeps its own colours)
- `iconName` — optional gallery icon, e.g. `filled/park` (Material icons, drawn in the pin colour); a pin has `iconUrl` or `iconName`, not both
- `order` — display order in the pin list

**Asset**
- One row per uploaded file: storage `key`, `kind` (`background` | `icon`), `status` (`pending` until the server validates the file, then `ready`), content type, size and dimensions
- Maps and pins only accept URLs of `ready` assets; files are deleted once no map or pin uses them

## Getting Started

Requires Node.js 20+ and a Postgres database. On macOS: `brew install postgresql@17 && brew services start postgresql@17 && createdb svgmap`.

```bash
npm install                 # also generates the Prisma client
cp .env.example .env        # then set DATABASE_URL / DATABASE_URL_UNPOOLED
npx prisma migrate deploy   # create the tables
npm run dev
```

Open [http://localhost:3001](http://localhost:3001).

Set `BETTER_AUTH_SECRET` (`openssl rand -base64 32`) and `AUTH_EMAIL_PASSWORD=true` to sign up with email and password. Google and Apple sign-in need provider setup (see `launch-plan/02-accounts.md`).

Leave the `R2_*` variables unset locally and uploads are stored in `.uploads/` instead, using the same presign → upload → complete flow as production.

## Commands

```bash
npm run dev          # Start dev server (http://localhost:3001)
npm run build        # Apply pending migrations, then production build + type check
npm run start        # Serve the production build
npm run lint         # ESLint
npm run db:migrate   # Create + apply a migration after editing schema.prisma
npm run db:studio    # GUI to browse/edit the database
```

## Embedding a Map

Every map has a shareable embed URL at `/embed/[id]`. The embed page uses a bare layout with no navigation and sends `Content-Security-Policy: frame-ancestors *` so it can be placed inside an `<iframe>` on any domain.

The editor surfaces a ready-to-copy snippet:

```html
<iframe src="http://your-domain/embed/<map-id>" width="800" height="600" frameborder="0"></iframe>
```

## Deployment

Production runs on **Vercel**, with **Neon** Postgres and **Cloudflare R2** for uploads. See [launch-plan/](launch-plan/README.md) for the setup steps and env vars.

- **Migrations** run during every Vercel build (`npm run build` → `prisma migrate deploy`), using `DATABASE_URL_UNPOOLED`.
- **Uploads** go straight from the browser to R2 with presigned URLs, so they don't hit Vercel's request size limit. The server then reads each file back to validate it. Serve the bucket from its own domain (e.g. `cdn.<domain>`) so uploaded SVGs can't run script on the app's origin.
- **Node version**: Prisma is pinned to v5; Prisma 7 needs Node.js ≥ 20.19.
