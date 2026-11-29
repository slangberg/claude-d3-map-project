import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { findReadyAsset } from "@/lib/assets";
import { getCurrentUser, unauthorized } from "@/lib/authz";

/** The signed-in user's maps. */
export async function GET() {
  const user = await getCurrentUser();
  if (!user) return unauthorized();

  const maps = await prisma.map.findMany({
    where: { userId: user.id },
    select: { id: true, title: true, backgroundUrl: true, updatedAt: true },
    orderBy: { updatedAt: "desc" },
  });
  return NextResponse.json(maps);
}

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return unauthorized();

  try {
    const { title, backgroundUrl } = await req.json();

    if (typeof title !== "string" || !title.trim()) {
      return NextResponse.json({ error: "Missing title" }, { status: 400 });
    }
    // Must be the user's own validated upload. Dimensions come from the
    // server's measurement of it, not the request.
    const background = await findReadyAsset(backgroundUrl, "background", user.id);
    if (!background?.width || !background.height) {
      return NextResponse.json({ error: "Upload a background image first" }, { status: 400 });
    }

    const map = await prisma.map.create({
      data: {
        title: title.trim(),
        backgroundUrl,
        backgroundWidth: background.width,
        backgroundHeight: background.height,
        userId: user.id,
      },
      include: { pins: true },
    });

    return NextResponse.json(map, { status: 201 });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: "Failed to create map" }, { status: 500 });
  }
}
