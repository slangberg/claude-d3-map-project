import { headers } from "next/headers";
import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

/**
 * Authorization checks. Every API route and editor page calls these; proxy.ts
 * only does convenience redirects and is never the real check.
 *
 * Other users' maps and pins are reported as "not found" (404), not
 * "forbidden" (403), so IDs can't be probed for existence.
 */

export async function getCurrentUser() {
  const session = await auth.api.getSession({ headers: await headers() });
  return session?.user ?? null;
}

export const unauthorized = () => NextResponse.json({ error: "Sign in required" }, { status: 401 });
export const notFound = () => NextResponse.json({ error: "Not found" }, { status: 404 });

/** The map if `userId` owns it, else null. */
export function findOwnedMap(mapId: unknown, userId: string) {
  if (typeof mapId !== "string") return null;
  return prisma.map.findFirst({ where: { id: mapId, userId } });
}

/** The pin if `userId` owns its map, else null. */
export function findOwnedPin(pinId: unknown, userId: string) {
  if (typeof pinId !== "string") return null;
  return prisma.pin.findFirst({ where: { id: pinId, map: { userId } } });
}
