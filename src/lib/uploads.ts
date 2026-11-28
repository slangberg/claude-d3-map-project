import sizeOf from "image-size";
import type { AssetKind } from "@prisma/client";

/** Upload rules per asset kind. Extensions come from here, never from the user's filename. */
export const UPLOAD_RULES: Record<AssetKind, { maxBytes: number; types: Record<string, string> }> = {
  background: {
    maxBytes: 20 * 1024 * 1024,
    types: { "image/png": "png", "image/jpeg": "jpg", "image/webp": "webp", "image/svg+xml": "svg" },
  },
  icon: {
    maxBytes: 2 * 1024 * 1024,
    types: { "image/svg+xml": "svg" },
  },
};

export function isAssetKind(value: unknown): value is AssetKind {
  return value === "background" || value === "icon";
}

/** True if the file's first bytes match its declared type. */
export function matchesContentType(buffer: Buffer, contentType: string): boolean {
  switch (contentType) {
    case "image/png":
      return buffer.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
    case "image/jpeg":
      return buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
    case "image/webp":
      return buffer.toString("ascii", 0, 4) === "RIFF" && buffer.toString("ascii", 8, 12) === "WEBP";
    case "image/svg+xml":
      return /<svg[\s>]/i.test(buffer.toString("utf8", 0, 4096));
    default:
      return false;
  }
}

// Things that can run script or load active content when an SVG is opened
// directly. Rejecting is safer than trying to sanitize.
const UNSAFE_SVG_PATTERNS: [RegExp, string][] = [
  [/<script[\s>]/i, "<script> elements"],
  [/\son[a-z]+\s*=/i, "event handler attributes (onload, onclick, …)"],
  [/javascript:/i, "javascript: URLs"],
  [/<foreignObject[\s>]/i, "<foreignObject> elements"],
  [/<(iframe|embed|object)[\s>]/i, "embedded content"],
  [/<!ENTITY/i, "XML entity declarations"],
];

/** Returns a reason the SVG is rejected, or null if it's acceptable. */
export function unsafeSvgReason(svg: string): string | null {
  for (const [pattern, reason] of UNSAFE_SVG_PATTERNS) {
    if (pattern.test(svg)) return `SVG contains ${reason}, which aren't allowed.`;
  }
  return null;
}

const DEFAULT_SIZE = { width: 1200, height: 800 };

/** Pixel dimensions of an image (for SVGs: viewBox, then width/height attributes). */
export function imageDimensions(buffer: Buffer, contentType: string): { width: number; height: number } {
  if (contentType !== "image/svg+xml") {
    const { width, height } = sizeOf(buffer);
    return { width: width ?? DEFAULT_SIZE.width, height: height ?? DEFAULT_SIZE.height };
  }
  const svg = buffer.toString("utf8");
  const viewBox = svg.match(/viewBox=["']\s*[-\d.]+[\s,]+[-\d.]+[\s,]+([\d.]+)[\s,]+([\d.]+)\s*["']/);
  if (viewBox) {
    return { width: Math.round(parseFloat(viewBox[1])), height: Math.round(parseFloat(viewBox[2])) };
  }
  const width = svg.match(/<svg[^>]*\swidth=["']([\d.]+)/);
  const height = svg.match(/<svg[^>]*\sheight=["']([\d.]+)/);
  return {
    width: width ? Math.round(parseFloat(width[1])) : DEFAULT_SIZE.width,
    height: height ? Math.round(parseFloat(height[1])) : DEFAULT_SIZE.height,
  };
}
