import { loadIconStyle, parseIconRef, IconStyle } from "@/lib/materialIcons";

/** Inner SVG markup for a gallery icon ref like "filled/park", or null if it doesn't exist. */
export async function getIconBody(ref: unknown): Promise<string | null> {
  const parsed = parseIconRef(ref);
  if (!parsed) return null;
  const index = await loadIconStyle(parsed.style);
  return Object.hasOwn(index, parsed.name) ? index[parsed.name] : null;
}

/**
 * Adds `iconBody` (the icon's SVG markup, looked up by name from the bundled
 * Material icon set, never from user input) to each pin that uses a gallery icon.
 */
export async function withIconBodies<T extends { iconName: string | null }>(
  pins: T[],
): Promise<(T & { iconBody: string | null })[]> {
  const styles = new Set<IconStyle>();
  for (const p of pins) {
    const parsed = parseIconRef(p.iconName);
    if (parsed) styles.add(parsed.style);
  }
  const indexes = new Map<IconStyle, Record<string, string>>();
  await Promise.all([...styles].map(async (s) => indexes.set(s, await loadIconStyle(s))));

  return pins.map((p) => {
    const parsed = parseIconRef(p.iconName);
    const index = parsed && indexes.get(parsed.style);
    const body = parsed && index && Object.hasOwn(index, parsed.name) ? index[parsed.name] : null;
    return { ...p, iconBody: body };
  });
}
