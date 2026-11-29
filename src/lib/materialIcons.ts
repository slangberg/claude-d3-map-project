/**
 * Material Design icon gallery (from @material-design-icons/svg).
 *
 * Gallery icons are stored on a pin by reference (`iconName`, e.g. "filled/park")
 * and drawn inline in the pin's colour via `fill="currentColor"`. The per-style
 * index (icon name → inner SVG markup, viewBox 0 0 24 24) is generated into
 * src/generated/icons by scripts/build-icon-index.mjs, and loaded on demand.
 */

export const ICON_STYLES = ["filled", "outlined", "round", "sharp"] as const;
export type IconStyle = (typeof ICON_STYLES)[number];

/** Icon name → inner SVG markup */
export type IconIndex = Record<string, string>;

export interface GalleryIcon {
  style: IconStyle;
  name: string;
  body: string;
}

// Static import() calls so the bundler can split each style into its own chunk.
const loaders: Record<IconStyle, () => Promise<{ default: unknown }>> = {
  filled: () => import("@/generated/icons/filled.json"),
  outlined: () => import("@/generated/icons/outlined.json"),
  round: () => import("@/generated/icons/round.json"),
  sharp: () => import("@/generated/icons/sharp.json"),
};

export const loadIconStyle = (style: IconStyle): Promise<IconIndex> =>
  loaders[style]().then((m) => m.default as IconIndex);

/** "filled/park" ↔ { style: "filled", name: "park" } */
export const iconRef = (style: IconStyle, name: string) => `${style}/${name}`;

export function parseIconRef(ref: unknown): { style: IconStyle; name: string } | null {
  if (typeof ref !== "string") return null;
  const m = ref.match(/^(filled|outlined|round|sharp)\/([a-z0-9_]+)$/);
  return m ? { style: m[1] as IconStyle, name: m[2] } : null;
}

export const iconLabel = (name: string) => name.replace(/_/g, " ");
