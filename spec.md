# Pinscape (formerly SVG Map Builder) — Specification

## Overview

A Next.js web application for creating embeddable interactive SVG infographic maps. Users upload a background image, click to place pin markers (with optional custom SVG icons), and fill in tooltip content per pin. The resulting map is delivered as an iframe embed with zoom/pan, tooltips, and full touch/keyboard support.

---

## Tech Stack

- **Next.js 16** with App Router + TypeScript
- **D3.js** (`d3-zoom`, `d3-selection`, `d3-transition`) for zoom/pan gesture handling
- **Tailwind CSS** + **shadcn/ui** (Radix) for styling and components; dark theme by default via `next-themes`
- **Storybook** for component development (`*.stories.tsx` next to each component)
- **Prisma 5 + SQLite** for persistence (swap provider to PostgreSQL for production)
- **`image-size`** npm package to capture background image dimensions at upload time
- **`uuid`** for generating unique IDs for uploaded files

> Note: Prisma v5 is used because the local Node.js version is 20.12.2. Prisma v7 requires Node.js 20.19+.

---

## Bootstrap Commands

```bash
npx create-next-app@latest . --typescript --tailwind --eslint --app --src-dir --import-alias "@/*"
npm install d3-zoom d3-selection d3-transition image-size uuid
npm install --save-dev @types/d3-zoom @types/d3-selection @types/uuid
npm install prisma@5 @prisma/client@5
npx prisma init --datasource-provider sqlite
npx prisma migrate dev --name init
```

---

## Data Model (`prisma/schema.prisma`)

```prisma
model Map {
  id               String   @id @default(uuid())
  title            String
  backgroundUrl    String
  backgroundWidth  Int
  backgroundHeight Int
  createdAt        DateTime @default(now())
  updatedAt        DateTime @updatedAt
  pins             Pin[]
}

model Pin {
  id        String   @id @default(uuid())
  mapId     String
  map       Map      @relation(fields: [mapId], references: [id], onDelete: Cascade)
  xPercent  Float    // 0–100, percentage of image width
  yPercent  Float    // 0–100, percentage of image height
  iconUrl   String?  // null = default dot pin
  title     String
  content   String   @default("")
  category  String   @default("")   // free-text label for grouping pins
  color     String   @default("#ef4444")  // hex color, applied to default dot pin
  order     Int      @default(0)
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt
}
```

Key decisions:
- Positions stored as percentages → correct at any rendered size
- `backgroundWidth/Height` captured at upload → drives `viewBox` everywhere, no async image reads at render time
- `onDelete: Cascade` removes pins when a map is deleted
- `category` is a free-text string (not a foreign key) — no separate Category table, keeping the model simple
- `color` is stored as a hex string (e.g. `#ef4444`); only applied when `iconUrl` is null (custom icon takes visual precedence)

---

## File Structure

```
svg-map/
├── prisma/
│   ├── schema.prisma
│   └── dev.db                        # SQLite database (gitignored)
├── public/uploads/
│   ├── backgrounds/                  # uploaded background images (gitignored)
│   └── icons/                        # uploaded SVG pin icons (gitignored)
├── src/
│   ├── app/
│   │   ├── layout.tsx                # root layout with nav
│   │   ├── page.tsx                  # home: map list
│   │   ├── maps/
│   │   │   ├── new/page.tsx          # create map (upload background + title)
│   │   │   └── [id]/
│   │   │       ├── page.tsx          # full-chrome preview + embed code
│   │   │       └── edit/page.tsx     # editor
│   │   ├── embed/
│   │   │   └── [id]/
│   │   │       ├── layout.tsx        # bare layout: no nav, overflow hidden
│   │   │       └── page.tsx          # server-rendered embeddable viewer
│   │   └── api/
│   │       ├── maps/route.ts         # GET list, POST create
│   │       ├── maps/[id]/route.ts    # GET, PUT, DELETE
│   │       ├── pins/route.ts         # POST create, PUT update, DELETE
│   │       ├── upload/background/route.ts
│   │       └── upload/icon/route.ts
│   ├── components/
│   │   ├── editor/
│   │   │   ├── MapEditor.tsx         # shell, owns selectedPinId state
│   │   │   ├── EditorCanvas.tsx      # SVG canvas, click-to-place, no zoom
│   │   │   ├── PinMarker.tsx         # draggable pin element
│   │   │   ├── PinSidebar.tsx        # tooltip form + icon upload
│   │   │   ├── BackgroundUploader.tsx
│   │   │   └── IconUploader.tsx
│   │   ├── viewer/
│   │   │   ├── MapViewer.tsx         # shell, keyboard handlers, tooltip state
│   │   │   ├── ViewerCanvas.tsx      # SVG + useD3Zoom + zoom-group
│   │   │   ├── PinOverlay.tsx        # maps pins → PinDot
│   │   │   ├── PinDot.tsx            # SVG pin (custom icon or default circle)
│   │   │   └── Tooltip.tsx           # absolute-positioned tooltip popup
│   │   ├── common/                   # app-level shared components
│   │   │   ├── AppHeader.tsx         # top bar on every page
│   │   │   ├── EmbedCodeBox.tsx      # <iframe> snippet + link, copy buttons
│   │   │   ├── MapCard.tsx           # card on home page
│   │   │   └── …                     # DeleteMapDialog, ThemeToggle, ZoomControls, PinGraphic, …
│   │   └── ui/                       # shadcn/ui primitives (button, dialog, input, …)
│   ├── hooks/
│   │   ├── useD3Zoom.ts              # d3-zoom setup/teardown, returns controls
│   │   └── usePinDrag.ts             # pointer capture drag for editor
│   ├── lib/
│   │   ├── prisma.ts                 # PrismaClient singleton (dev HMR safe)
│   │   └── uploadFile.ts             # server-side file write helper
│   └── types/index.ts                # MapData, PinData, shared interfaces
├── next.config.ts                    # embed route X-Frame-Options override
└── spec.md                           # this file
```

---

## Routes

### Pages

| Route | File | Purpose |
|---|---|---|
| `/` | `app/page.tsx` | List all maps |
| `/maps/new` | `app/maps/new/page.tsx` | Create map (upload background + title) |
| `/maps/[id]` | `app/maps/[id]/page.tsx` | Preview with embed code panel |
| `/maps/[id]/edit` | `app/maps/[id]/edit/page.tsx` | Full editor |
| `/embed/[id]` | `app/embed/[id]/page.tsx` | Iframe-safe viewer, no chrome |

### API Routes

| Route | Methods | Purpose |
|---|---|---|
| `/api/maps` | GET, POST | List maps / create map |
| `/api/maps/[id]` | GET, PUT, DELETE | Fetch / update title / delete map |
| `/api/pins` | POST, PUT, DELETE | Create / update / delete pin |
| `/api/upload/background` | POST | Upload background image, return URL + dimensions |
| `/api/upload/icon` | POST | Upload SVG pin icon, return URL |

---

## Architectural Details

### SVG Structure for Zoom

```svg
<svg ref={svgRef} viewBox="0 0 W H" width="100%" height="100%">
  <g id="zoom-group">           <!-- D3 writes transform here; React never touches it -->
    <image href={bgUrl} width={W} height={H} />
    <PinOverlay pins={pins} />  <!-- pins inherit zoom transform automatically -->
  </g>
</svg>
```

Pins inside `#zoom-group` move with the background automatically — no pixel recalculation needed on zoom events.

### D3 Zoom Integration (`useD3Zoom.ts`)

```typescript
useEffect(() => {
  const svg = select(svgRef.current);
  const zoomBehavior = zoom()
    .scaleExtent([0.5, 8])
    .on('zoom', (event) => {
      select(svgRef.current).select('#zoom-group')
        .attr('transform', event.transform);
    });
  svg.call(zoomBehavior);
  return () => { svg.on('.zoom', null); }; // cleanup on unmount
}, []);

// Returns: { zoomIn, zoomOut, resetZoom, pan }
```

D3 is used only for gesture normalization (mouse wheel, touch, pointer) and transform interpolation. React owns all rendering; D3 only mutates the `transform` attribute on `#zoom-group`.

### Pin Positioning

**Editor (click-to-place):**
```typescript
const rect = svgEl.getBoundingClientRect();
const xPercent = ((e.clientX - rect.left) / rect.width) * 100;
const yPercent = ((e.clientY - rect.top) / rect.height) * 100;
// Editor has no zoom, rendered SVG dimensions map directly to viewBox
```

**Viewer (render inside zoom-group):**
```typescript
const svgX = (pin.xPercent / 100) * map.backgroundWidth;
const svgY = (pin.yPercent / 100) * map.backgroundHeight;
// <g transform={`translate(${svgX}, ${svgY})`}>
```

### Pin Categories and Colors

Each pin has a `category` (free-text label) and a `color` (hex string).

**Editor (`PinSidebar`):** Adds two new fields:
- **Category** — text input, autocompletes from categories already used on the same map
- **Color** — color picker (a row of preset swatches + a native `<input type="color">` for custom values)

**Viewer (`PinDot`):** When `iconUrl` is null, the default dot pin renders using `pin.color` instead of the hardcoded red. When `iconUrl` is set, the custom icon is used as-is and `color` is ignored visually.

**Tooltip (`Tooltip.tsx`):** If `pin.category` is non-empty, it is shown as a small label above the pin title, styled with the pin's color as a tint.

**Legend:** The viewer shows a legend if any pin on the map has a non-empty category. It lists each unique category with its color swatch. Clicking a category label in the legend filters the visible pins to that category only; clicking again deselects (shows all).

### Tooltip Positioning

Tooltip is an HTML `<div>` positioned absolutely over the container. When a pin is clicked, its screen position is computed using `svgElement.getScreenCTM()` × the pin's SVG coordinates, accounting for the current zoom transform.

### Embed Route

- `app/embed/[id]/layout.tsx` overrides the root layout entirely (no nav, no padding, `overflow: hidden`)
- `app/embed/[id]/page.tsx` is a Server Component that queries Prisma directly → single-request load, no client hydration delay
- `next.config.ts` sets `X-Frame-Options: ALLOWALL` + `Content-Security-Policy: frame-ancestors *` for `/embed/*` paths only

### File Upload

- `POST /api/upload/background` — validates MIME type (PNG/JPG/SVG/WebP) + 20MB limit, writes to `public/uploads/backgrounds/{uuid}.ext`, returns `{ url, width, height }`
- `POST /api/upload/icon` — SVG only, 2MB limit, writes to `public/uploads/icons/{uuid}.svg`, returns `{ url }`
- **Production swap:** replace `writeFile` in `src/lib/uploadFile.ts` with an S3/R2 SDK call. The URL string is used everywhere else unchanged.

### Keyboard Controls (viewer container, `tabIndex={0}`)

| Key | Action |
|---|---|
| `+` / `=` | Zoom in ×1.3 |
| `-` | Zoom out ×0.77 |
| `0` | Reset zoom |
| `ArrowUp/Down/Left/Right` | Pan 50px |
| `Escape` | Close active tooltip |

---

## Dev Commands

```bash
npm run dev          # start development server
npm run build        # production build
npx prisma studio    # browse/edit database in browser
npx prisma migrate dev --name <name>  # create and apply a new migration
```
