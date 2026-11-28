import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { deleteUnreferencedAssets } from "@/lib/assets";

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const map = await prisma.map.findUnique({
    where: { id },
    include: { pins: { orderBy: { order: "asc" } } },
  });
  if (!map) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json(map);
}

export async function PUT(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  try {
    const body = await req.json();
    const map = await prisma.map.update({
      where: { id },
      data: { title: body.title },
      include: { pins: { orderBy: { order: "asc" } } },
    });
    return NextResponse.json(map);
  } catch {
    return NextResponse.json({ error: "Failed to update" }, { status: 500 });
  }
}

export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const map = await prisma.map.findUnique({
    where: { id },
    select: { backgroundUrl: true, pins: { select: { iconUrl: true } } },
  });
  if (!map) return NextResponse.json({ error: "Not found" }, { status: 404 });

  await prisma.map.delete({ where: { id } });
  // Pins cascade with the map; then remove files nothing else uses.
  await deleteUnreferencedAssets([map.backgroundUrl, ...map.pins.map((p) => p.iconUrl)]);
  return new NextResponse(null, { status: 204 });
}
