# How it works

## 1. The map is an SVG sized to the image

When an image is uploaded, the server measures its pixel width and height (raster formats with `image-size`, SVGs from their `viewBox`) and stores them on the map. Every map is then rendered as:

```tsx
<svg viewBox={`0 0 ${backgroundWidth} ${backgroundHeight}`} width="100%" height="100%">
  <g id="zoom-group">
    <image href={backgroundUrl} width={backgroundWidth} height={backgroundHeight} />
    {pins}
  </g>
</svg>
```

Because the `viewBox` matches the image, one SVG unit is one image pixel, whatever size the SVG is drawn on screen. The browser handles scaling for any container or iframe size.

## 2. Pins are stored as percentages

A pin isn't stored as `(x, y)` pixels but as `xPercent` / `yPercent` (0–100) of the image:

```ts
const svgX = (pin.xPercent / 100) * backgroundWidth;
const svgY = (pin.yPercent / 100) * backgroundHeight;
// rendered as <g transform={`translate(${svgX}, ${svgY})`}>…</g>
```

That makes pin positions independent of resolution. They mean the same spot whether the image is shown at 300 px or 3000 px wide, and would survive swapping the background for a higher-resolution copy.

## 3. Zoom and pan: D3 owns one attribute

[`useD3Zoom`](../src/hooks/useD3Zoom.ts) attaches `d3-zoom` to the `<svg>`. On every zoom event, D3 writes the transform straight onto `<g id="zoom-group">`:

```ts
zoom().scaleExtent([0.5, 8]).clickDistance(4)
  .on("zoom", (event) => select(svg).select("#zoom-group").attr("transform", event.transform.toString()));
```

The image and all pins are children of that group, so they move and scale together with no React re-render per frame. The key rule: **React never sets `transform` on `#zoom-group`.** If it did, the next render would overwrite D3's state and the map would jump.

Details worth knowing:
- `clickDistance(4)`: a press that moves less than 4 px counts as a click, not a pan. That's what lets "click to add a pin" coexist with "drag to pan".
- The hook also exposes `zoomIn`, `zoomOut`, `resetZoom`, `pan` and `centerOn`, which run as short `d3-transition` animations. They're used by the on-screen buttons, the keyboard shortcuts (`+` `-` `0`, arrows, `Esc`), and the pin list ("jump to pin").
- `centerOn(x, y, scale)` builds `zoomIdentity.scale(k).translate(w/2k − x, h/2k − y)`, which puts a content point in the middle of the viewport.

## 4. Turning a click into a pin position

Placing a pin (and dragging one) has to undo every layer between the screen and the image:

```mermaid
flowchart LR
    A["Screen px<br/>(clientX, clientY)"] -->|"− svg rect, ÷ rect size, × viewBox"| B["SVG viewBox units"]
    B -->|"invert zoom: (v − t.x) ÷ t.k"| C["Image px<br/>(content coords)"]
    C -->|"÷ image size × 100"| D["xPercent, yPercent"]
```

```ts
const svgX = ((e.clientX - rect.left) / rect.width) * backgroundWidth;  // screen → viewBox
const t = zoomTransform(svg);                                          // current D3 transform
const contentX = (svgX - t.x) / t.k;                                  // undo pan and zoom
const xPercent = (contentX / backgroundWidth) * 100;                  // store as a percentage
```

[`usePinDrag`](../src/hooks/usePinDrag.ts) uses the same maths on every `pointermove`. It holds the pointer with `setPointerCapture` (so a fast drag can't lose the pin) and stops the event from reaching D3, so dragging a pin doesn't pan the map. While dragging it updates the pin's `transform` directly; on `pointerup` it clamps the position to 0–100 % and saves once.

## 5. Tooltips are HTML, placed with SVG maths

Tooltips are regular HTML `<div>`s positioned over the map rather than SVG text. That gives normal text wrapping and styling, and the tooltip doesn't shrink when you zoom out. To place one, the viewer asks the browser where a pin's point lands on screen:

```ts
const pt = svg.createSVGPoint(); pt.x = svgX; pt.y = svgY;
const screen = pt.matrixTransform(zoomGroup.getScreenCTM()); // includes viewBox scaling + D3 transform
const position = { x: screen.x - container.left, y: screen.y - container.top };
```

The same calculation runs on every zoom event, so an open tooltip stays attached to its pin while you pan and zoom.

## 6. Editing and saving

The editor ([`MapEditor`](../src/components/editor/MapEditor.tsx)) keeps the map in React state and calls the JSON API:

| Action | Request | UI behavior |
|---|---|---|
| Click empty map | `POST /api/pins` | Pin appears when the server returns it |
| Drag a pin | `PUT /api/pins` | Position updates immediately, saved in the background |
| Edit pin details | `PUT /api/pins` | Saved from the sidebar |
| Delete a pin | `DELETE /api/pins?id=…` | Removed from the list |
| Rename the map | `PUT /api/maps/[id]` | Saved when the title field loses focus |
| Delete the map | `DELETE /api/maps/[id]` | Two-step confirm on the map card or in the editor toolbar; removes the map, its pins, and its images from storage |

Every one of these routes checks that the signed-in user owns the map (see [Security](security.md)).

## 7. Uploading images

Images go **directly from the browser to Cloudflare R2**; the app server only signs and checks them. That avoids Vercel's ~4.5 MB request-body limit and keeps large files out of the serverless functions.

```mermaid
sequenceDiagram
    participant B as Browser
    participant A as Pinscape API
    participant DB as Postgres
    participant R2 as Cloudflare R2

    B->>A: POST /api/uploads/presign {kind, contentType, size}
    A->>A: check sign-in, type and size limits
    A->>DB: create Asset (status: pending, owner)
    A->>R2: sign a PUT URL (5 minutes, exact type and length)
    A-->>B: {assetId, uploadUrl, headers}
    B->>R2: PUT file (progress bar via XMLHttpRequest)
    B->>A: POST /api/uploads/complete {assetId}
    A->>R2: read the file back
    A->>A: check magic bytes, scan SVGs, measure width × height
    A->>DB: Asset → ready (+ dimensions)
    A-->>B: {url, width, height}
    B->>A: POST /api/maps {title, backgroundUrl}
    A->>DB: create Map using the Asset's measured dimensions
```

Implementation: [`uploadAsset.ts`](../src/lib/uploadAsset.ts) (browser), [`presign`](../src/app/api/uploads/presign/route.ts) and [`complete`](../src/app/api/uploads/complete/route.ts) (server), [`storage.ts`](../src/lib/storage.ts) (R2 access).

**Local development without Cloudflare.** If the `R2_*` variables aren't set, `storage.ts` switches to a local driver. The "presigned URL" points at `/api/uploads/local/<key>`, which writes to `.uploads/` and serves files back. The browser code is identical either way, so the full flow can be developed and tested offline. The local driver refuses to run on Vercel.

**Cleanup.** When a map or pin is deleted, or a pin's icon replaced, files that no other map or pin uses are deleted from storage. Deleting an account removes all of that user's files.

## 8. Accounts and sessions

[Better Auth](https://www.better-auth.com) handles sign-up, sign-in and sessions. Its endpoints are mounted at `/api/auth/*` by a single catch-all route.

```mermaid
sequenceDiagram
    participant B as Browser
    participant P as proxy.ts
    participant S as Page / API route
    participant BA as Better Auth
    participant DB as Postgres

    B->>BA: POST /api/auth/sign-up/email {name, email, password}
    BA->>DB: create user + account (hashed password) + session
    BA-->>B: Set-Cookie: session token (httpOnly)
    B->>P: GET /maps/new
    P->>P: session cookie present? (cheap check)
    P->>S: continue
    S->>BA: getSession(headers)
    BA->>DB: look up session
    S-->>B: page for this user
```

- **`proxy.ts`** (Next 16's name for middleware) only checks whether a session cookie *exists* and redirects signed-out visitors to `/sign-in?next=…`. It's a convenience, not security.
- **The real check** is in every page and route: `getCurrentUser()` asks Better Auth to validate the session against the database.
- **Sign-in methods** are switched on by environment variables: email + password today; Google and Apple are coded and appear on the sign-in page as soon as their credentials are configured. Apple requires a client secret that's a short-lived signed JWT; [`apple.ts`](../src/lib/apple.ts) signs it from the `.p8` key at startup, so there's nothing to rotate by hand.

## 9. Embedding

`/embed/[id]` renders only the viewer: no header, no chrome, full-viewport, with its own minimal layout. `next.config.ts` sends `Content-Security-Policy: frame-ancestors *` for embed routes, which allows any website to put the map in an `<iframe>`. Embeds and map preview pages are public, so anyone with the link can view the map. Editing stays owner-only.
