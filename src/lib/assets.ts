import type { Asset, AssetKind } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { deleteObjects, keyFromPublicUrl } from "@/lib/storage";

/**
 * The ready Asset behind a URL, or null. Maps and pins only accept image URLs
 * that this app uploaded and validated, never arbitrary URLs.
 */
export async function findReadyAsset(url: unknown, kind: AssetKind): Promise<Asset | null> {
  if (typeof url !== "string") return null;
  const key = keyFromPublicUrl(url);
  if (!key) return null;
  const asset = await prisma.asset.findUnique({ where: { key } });
  return asset?.status === "ready" && asset.kind === kind ? asset : null;
}

/** Deletes the stored files (and Asset rows) for URLs no map or pin uses anymore. */
export async function deleteUnreferencedAssets(urls: (string | null)[]): Promise<void> {
  const keys: string[] = [];
  for (const url of new Set(urls)) {
    if (!url) continue;
    const key = keyFromPublicUrl(url);
    if (!key) continue;
    const [maps, pins] = await Promise.all([
      prisma.map.count({ where: { backgroundUrl: url } }),
      prisma.pin.count({ where: { iconUrl: url } }),
    ]);
    if (maps + pins === 0) keys.push(key);
  }
  if (keys.length === 0) return;
  await deleteObjects(keys);
  await prisma.asset.deleteMany({ where: { key: { in: keys } } });
}
