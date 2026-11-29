import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { deleteUnreferencedAssets } from "@/lib/assets";
import { findOwnedMap, getCurrentUser, notFound, unauthorized } from "@/lib/authz";

type Params = { params: Promise<{ id: string }> };

/** Public, like the /maps/[id] and /embed/[id] pages. */
export async function GET(_req: Request, { params }: Params) {
  const { id } = await params;
  const map = await prisma.map.findUnique({
    where: { id },
    include: { pins: { orderBy: { order: "asc" } } },
  });
  if (!map) return notFound();
  return NextResponse.json(map);
}

export async function PUT(req: Request, { params }: Params) {
  const user = await getCurrentUser();
  if (!user) return unauthorized();
  const { id } = await params;
  if (!(await findOwnedMap(id, user.id))) return notFound();

  const { title } = await req.json().catch(() => ({}));
  if (typeof title !== "string" || !title.trim()) {
    return NextResponse.json({ error: "Missing title" }, { status: 400 });
  }

  const map = await prisma.map.update({
    where: { id },
    data: { title: title.trim() },
    include: { pins: { orderBy: { order: "asc" } } },
  });
  return NextResponse.json(map);
}

export async function DELETE(_req: Request, { params }: Params) {
  const user = await getCurrentUser();
  if (!user) return unauthorized();
  const { id } = await params;

  // Note the map's files before deleting it.
  const map = await prisma.map.findFirst({
    where: { id, userId: user.id },
    select: { id: true, backgroundUrl: true, pins: { select: { iconUrl: true } } },
  });
  if (!map) return notFound();

  // Deletes the map; its pins cascade.
  await prisma.map.delete({ where: { id: map.id } });

  // Then remove its images from storage, unless another map or pin uses them.
  // The map is already gone, so a storage hiccup is logged rather than failing
  // the request; any file left behind is an orphan for the cleanup job.
  try {
    await deleteUnreferencedAssets([map.backgroundUrl, ...map.pins.map((p) => p.iconUrl)]);
  } catch (err) {
    console.error(`Map ${map.id} deleted, but removing its files failed:`, err);
  }
  return new NextResponse(null, { status: 204 });
}
