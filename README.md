# Pinscape

A Next.js web application for creating and embedding interactive SVG infographic maps. Upload a background image, place annotated pins on it, and share the result as an embeddable iframe.

**Live:** https://www.pinscape.io · **Docs:** [how it's built and how it works](docs/README.md)

## Features

- Upload any image as a map background
- Click to place pins at precise percentage-based positions (resolution-independent)
- Add a title, rich text content, and a custom SVG icon to each pin
- Pan and zoom the map via D3-powered interactions
- Click a pin to open a tooltip with its details
- Pin list with search and category groups; pin size and colour controls
- Share dialog with embed size options and a copyable link
- Dark theme by default, with a light / system switch (embeds always stay dark)
- Copy a one-line `<iframe>` embed code to drop the map into any website
- Accounts (email + password; Google and Apple sign-in ready to switch on); each user edits only their own maps, while map pages and embeds stay public by link
- Uploads go straight from the browser to object storage (Cloudflare R2), with a local disk fallback for development

## Tech Stack

| Layer | Technology |
|---|---|
| Framework | Next.js 16 (App Router, TypeScript) |
| Styling | Tailwind CSS 4 + [shadcn/ui](https://ui.shadcn.com) (Radix), `next-themes`, Sonner toasts, Lucide icons |
| Component workshop | Storybook 10 (`@storybook/nextjs-vite`) |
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
      PinListPanel.tsx         # Collapsible, searchable pin list grouped by category
      PinSizePopover.tsx       # Pin size sliders (live preview, saved on release)
      BackgroundUploader.tsx   # Background image upload control
      IconUploader.tsx         # Pin icon control: gallery, upload, remove
      IconGallery.tsx          # Searchable Material icon gallery
    viewer/
      MapViewer.tsx            # Top-level viewer shell
      ViewerCanvas.tsx         # SVG canvas with D3 zoom (read-only)
      PinDot.tsx               # Rendered pin dot inside the SVG
      PinOverlay.tsx           # Clickable hit-target layer over each pin
      Tooltip.tsx              # HTML tooltip positioned over a clicked pin
    auth/
      SignInForm.tsx           # Sign in / create account tabs
      UserMenu.tsx             # Avatar menu: theme, sign out, delete account
    common/                    # App-level shared components
      AppHeader.tsx            # Top bar used on every page
      MapCard.tsx              # Card shown on the home page map list
      EmbedCodeBox.tsx         # Embed / link tabs with size options and copy buttons
      DeleteMapDialog.tsx      # Confirm-and-delete dialog for a map
      ThemeToggle.tsx          # Light / dark / system switch
      ZoomControls.tsx         # Floating zoom buttons for both canvases
      ColorSwatchPicker.tsx, PasswordInput.tsx, PinGraphic.tsx
    ui/                        # shadcn/ui primitives (generated; add with `npx shadcn@latest add <name>`)
    providers.tsx              # Theme, tooltip and toast providers
    *.stories.tsx              # Storybook stories live next to each component

  stories/                     # Shared Storybook fixtures and decorators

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

.storybook/                    # Storybook config (theme switcher, global CSS)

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
npm run storybook    # Component workshop (http://localhost:6006)
npm run build-storybook  # Static Storybook build in storybook-static/
```

## UI and Storybook

The interface is built with [shadcn/ui](https://ui.shadcn.com) on Radix primitives.

- `src/components/ui/` holds the generated shadcn components; app components are in `common/`, `editor/`, `viewer/` and `auth/`.
- Theme colours are CSS variables in `src/app/globals.css` (zinc + blue), with extra `canvas`, `success` and `warning` tokens. Dark is the default (`next-themes`); users can switch to light or system from the account menu.
- Feedback uses toasts (Sonner), and destructive actions (delete pin, map or account) ask for confirmation.
- Editor shortcuts: `⌘S` / `Ctrl+S` saves the selected pin; `+` `-` `0` and arrow keys zoom and pan.

Every component in `common/`, `editor/`, `viewer/` and `auth/` that renders UI has a `*.stories.tsx` next to it. Stories use the sample data in `src/stories/fixtures.ts`, so Storybook needs no database or uploads. The toolbar switches between dark and light.

## Embedding a Map

Every map has a shareable embed URL at `/embed/[id]`. The embed page uses a bare layout with no navigation and sends `Content-Security-Policy: frame-ancestors *` so it can be placed inside an `<iframe>` on any domain.

The editor's **Share** dialog and the map preview page show a ready-to-copy responsive snippet (full width, keeping the map's proportions) and a direct link:

```html
<iframe src="http://your-domain/embed/<map-id>" style="width:100%; aspect-ratio:4/3; border:0;" allowfullscreen></iframe>
```

## Deployment

Production runs on **Vercel**, with **Neon** Postgres and **Cloudflare R2** for uploads. See [launch-plan/](launch-plan/README.md) for the setup steps and env vars.

- **Migrations** run during every Vercel build (`npm run build` → `prisma migrate deploy`), using `DATABASE_URL_UNPOOLED`.
- **Uploads** go straight from the browser to R2 with presigned URLs, so they don't hit Vercel's request size limit. The server then reads each file back to validate it. Serve the bucket from its own domain (e.g. `cdn.<domain>`) so uploaded SVGs can't run script on the app's origin.
- **Node version**: Prisma is pinned to v5; Prisma 7 needs Node.js ≥ 20.19.
