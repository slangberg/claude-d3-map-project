# SVG Map Builder

A Next.js web application for creating and embedding interactive SVG infographic maps. Upload a background image, place annotated pins on it, and share the result as an embeddable iframe.

## Features

- Upload any image as a map background
- Click to place pins at precise percentage-based positions (resolution-independent)
- Add a title, rich text content, and a custom SVG icon to each pin
- Pan and zoom the map via D3-powered interactions
- Click a pin to open a tooltip with its details
- Copy a one-line `<iframe>` embed code to drop the map into any website
- SQLite database — zero external services required to run locally

## Tech Stack

| Layer | Technology |
|---|---|
| Framework | Next.js 16 (App Router, TypeScript) |
| Styling | Tailwind CSS |
| Database | SQLite via Prisma v5 |
| Zoom/Pan | d3-zoom |
| Image dimensions | image-size |
| Runtime | Node.js 20.12.2 |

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
      maps/[id]/route.ts       # GET, PATCH, DELETE a single map
      pins/route.ts            # POST create pin, PATCH update pin, DELETE pin
      upload/background/       # POST upload background image
      upload/icon/             # POST upload custom SVG pin icon

  components/
    editor/
      MapEditor.tsx            # Top-level editor shell
      EditorCanvas.tsx         # SVG canvas with D3 zoom, click-to-place pins
      PinMarker.tsx            # Draggable pin marker in the editor
      PinSidebar.tsx           # Form to edit a selected pin's details
      PinListPanel.tsx         # Ordered list of all pins on the map
      BackgroundUploader.tsx   # Background image upload control
      IconUploader.tsx         # SVG icon upload control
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
    uploadFile.ts              # Writes uploads to public/uploads/ (swap for S3/R2 in production)

  types/
    index.ts                   # Shared TypeScript types (MapData, PinData, etc.)

prisma/
  schema.prisma                # Database schema
  migrations/                  # Migration history

public/
  uploads/
    backgrounds/               # Uploaded background images
    icons/                     # Uploaded pin icons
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
- `iconUrl` — optional custom SVG icon
- `order` — display order in the pin list

## Getting Started

```bash
# Install dependencies
npm install

# Set up the database
npx prisma migrate dev --name init

# Start the dev server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Commands

```bash
npm run dev          # Start dev server (http://localhost:3000)
npm run build        # Production build + type check
npm run lint         # ESLint

npx prisma migrate dev --name <name>   # Create + apply a DB migration
npx prisma generate                    # Regenerate Prisma client after schema changes
npx prisma studio                      # GUI to browse/edit the database
```

## Embedding a Map

Every map has a shareable embed URL at `/embed/[id]`. The embed page uses a bare layout with no navigation and sets `X-Frame-Options: ALLOWALL` so it can be placed inside an `<iframe>` on any domain.

The editor surfaces a ready-to-copy snippet:

```html
<iframe src="http://your-domain/embed/<map-id>" width="800" height="600" frameborder="0"></iframe>
```

## Production Notes

- **File storage**: `src/lib/uploadFile.ts` writes uploads to `public/uploads/`. Replace the `writeFile` call there with an S3 or R2 SDK call to move to object storage — the rest of the app only uses the returned URL string.
- **Database**: SQLite is fine for single-server deployments. For multi-instance or serverless, swap the Prisma datasource to PostgreSQL and update `DATABASE_URL` in `.env`.
- **Node version**: Prisma v5 is pinned because Prisma v7 requires Node.js ≥ 20.19. Do not upgrade Prisma without upgrading Node first.
