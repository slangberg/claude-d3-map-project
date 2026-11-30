/** Sample data for Storybook stories. */
import type { MapSummary, PinData } from "@/types";

/** A small stand-in map image (inline SVG, so stories need no network or uploads). */
export const SAMPLE_MAP_IMAGE = `data:image/svg+xml;utf8,${encodeURIComponent(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 500">
  <rect width="800" height="500" fill="#9bc47a"/>
  <path d="M0 320 C150 260 260 380 400 300 S650 220 800 280 V500 H0Z" fill="#7fae5f"/>
  <path d="M120 0 C180 120 90 220 200 300 S260 440 220 500" stroke="#7cc4e8" stroke-width="28" fill="none"/>
  <g fill="#3f7a3a">${Array.from({ length: 40 }, (_, i) => `<circle cx="${(i * 97) % 800}" cy="${(i * 53) % 500}" r="${14 + (i % 4) * 4}"/>`).join("")}</g>
  <path d="M260 120 H700 M480 40 V460 M300 380 H760" stroke="#f3efe2" stroke-width="10" fill="none" stroke-linecap="round"/>
</svg>`)}`;

export const sampleMap: MapSummary = {
  id: "map-1",
  title: "Riverside Park",
  backgroundUrl: SAMPLE_MAP_IMAGE,
  updatedAt: "2026-11-29T15:30:00.000Z",
};

const basePin: PinData = {
  id: "pin-1",
  mapId: "map-1",
  xPercent: 42,
  yPercent: 38,
  iconUrl: null,
  iconName: null,
  iconBody: null,
  title: "Visitor Center",
  content: "Maps, restrooms and bike rentals.\nOpen 8am–6pm daily.",
  category: "Facilities",
  color: "#3b82f6",
  invisible: false,
  outlineColor: "#ffffff",
  order: 0,
};

export const samplePins: PinData[] = [
  basePin,
  { ...basePin, id: "pin-2", title: "Bathroom", content: "", category: "Facilities", color: "#ef4444", xPercent: 55, yPercent: 30 },
  { ...basePin, id: "pin-3", title: "Boat Launch", content: "Kayaks only.", category: "Activities", color: "#22c55e", xPercent: 20, yPercent: 60 },
  { ...basePin, id: "pin-4", title: "Picnic Lawn", content: "", category: "Activities", color: "#eab308", xPercent: 70, yPercent: 70 },
  { ...basePin, id: "pin-5", title: "Old Mill", content: "Built in 1868.", category: "", color: "#8b5cf6", xPercent: 80, yPercent: 20 },
  { ...basePin, id: "pin-6", title: "Lookout Point", content: "", category: "", color: "#f97316", xPercent: 35, yPercent: 80 },
];

/** Inner SVG markup for a gallery icon (Material "park", filled). */
export const PARK_ICON_BODY =
  '<path d="M17 12h2L12 2 5.05 12H7l-3.9 6h6.92v4h3.96v-4H21z"/>';
