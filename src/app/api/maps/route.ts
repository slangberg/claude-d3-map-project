import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { findReadyAsset } from "@/lib/assets";

export async function GET() {
  const maps = await prisma.map.findMany({
    select: {
      id: true,
      title: true,
      backgroundUrl: true,
      updatedAt: true,
    },
    orderBy: { updatedAt: "desc" },
  });
  return NextResponse.json(maps);
}

export async function POST(req: Request) {
  try {
    const { title, backgroundUrl } = await req.json();

    if (typeof title !== "string" || !title.trim()) {
      return NextResponse.json({ error: "Missing title" }, { status: 400 });
    }
    // Dimensions come from the server's own measurement of the upload, not the request.
    const background = await findReadyAsset(backgroundUrl, "background");
    if (!background?.width || !background.height) {
      return NextResponse.json({ error: "Upload a background image first" }, { status: 400 });
    }

    const map = await prisma.map.create({
      data: {
        title: title.trim(),
        backgroundUrl,
        backgroundWidth: background.width,
        backgroundHeight: background.height,
      },
      include: { pins: true },
    });

    return NextResponse.json(map, { status: 201 });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: "Failed to create map" }, { status: 500 });
  }
}
