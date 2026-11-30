# Overview

## The problem

Lots of useful maps aren't geographic: a venue floor plan, a festival site, a campus, a museum wing, a real-estate site plan, a hand-drawn trail map, a game world. They usually live as flat images. Making one interactive (zoomable, with clickable points of interest) normally means a custom build or a heavyweight mapping tool built for latitude and longitude.

Pinscape works with **any image as the map** and produces something you can drop into an existing website without touching its code.

## What it does

- **Upload any image** (PNG, JPG, WebP or SVG, up to 20 MB) as the map background.
- **Click to place pins.** Each pin has a title, description, category, color, and optionally a custom SVG icon.
- **Drag pins** to reposition them; the editor saves as you go.
- **Zoom and pan** with scroll, pinch, drag, on-screen buttons, or the keyboard (`+` `-` `0` and arrow keys).
- **Find pins fast:** the pin list groups pins by category and adds a search box once a map has more than five.
- **Light or dark:** dark by default, with a light / system switch in the account menu.
- **Click a pin** to open a tooltip with its details; a pin list lets visitors jump to any pin.
- **Embed anywhere** with a generated `<iframe>` snippet. The embed is a bare, full-bleed version of the map.
- **Accounts:** each user sees and edits only their own maps. Map pages and embeds are public to anyone with the link.

## User journey

```mermaid
flowchart TD
    A[Visit Pinscape] --> B{Signed in?}
    B -- no --> C[Landing page] --> D[Sign up / sign in]
    B -- yes --> E[My maps]
    D --> E
    E --> F[New map: title + upload image]
    F --> G[Editor: click to add pins, drag to move, edit details]
    G --> H[Preview page: public link + embed code]
    H --> I[Paste iframe into any website]
    I --> J[Visitors zoom, pan, click pins]
```

### 1. Create a map
On **New map**, the author names the map and drops in an image. The upload goes straight from the browser to cloud storage with a progress bar; the server then checks the file and measures its size. Large images never pass through the app server.

### 2. Edit
The editor shows the image with a crosshair cursor. Clicking anywhere adds a pin at that spot, even when zoomed in. The sidebar edits the selected pin: title, description, category, color, and a custom icon. Pins can be dragged to new positions, `⌘S` / `Ctrl+S` saves, and a toast confirms each save. The toolbar holds the map title (click to rename), a preview link, pin size controls, a **Share** dialog and a menu with delete.

### 3. Share
Each map has a public preview page, and the editor has a **Share** dialog, both with the embed code (width and height adjustable) and a direct link ready to copy:

```html
<iframe src="https://www.pinscape.io/embed/<map-id>" width="800" height="600" frameborder="0" allowfullscreen style="border:none; max-width:100%;"></iframe>
```

Only the owner sees the **Edit** button; everyone else gets a read-only view.

## Who it's for

| Use case | Example |
|---|---|
| Venues & events | Festival site map with stages, food and first aid |
| Education | Campus map with buildings and services |
| Tourism | Walking tour over an illustrated town map |
| Real estate | Development site plan with lots and amenities |
| Museums | Floor plan with exhibit highlights |
| Games & fiction | Interactive world map for a tabletop campaign |
