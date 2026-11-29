import type { Asset, AssetKind } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { deleteObjects, keyFromPublicUrl } from "@/lib/storage";

/**
 * The ready Asset behind a URL, if `userId` uploaded it; otherwise null.
 * Maps and pins only accept image URLs that the same user uploaded and the
 * server validated, never arbitrary URLs or other users' files.
 */
export async function findReadyAsset(url: unknown, kind: AssetKind, userId: string): Promise<Asset | null> {
  if (typeof url !== "string") return null;
  const key = keyFromPublicUrl(url);
  if (!key) return null;
  const asset = await prisma.asset.findUnique({ where: { key } });
  return asset?.status === "ready" && asset.kind === kind && asset.userId === userId ? asset : null;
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

/** Account deletion: remove every file the user uploaded. Their maps and pins cascade. */
export async function deleteUserUploads(userId: string): Promise<void> {
  const assets = await prisma.asset.findMany({ where: { userId }, select: { key: true } });
  await deleteObjects(assets.map((a) => a.key));
  await prisma.asset.deleteMany({ where: { userId } });
}
