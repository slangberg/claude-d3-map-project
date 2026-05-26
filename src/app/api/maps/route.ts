import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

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
    const body = await req.json();
    const { title, backgroundUrl, backgroundWidth, backgroundHeight } = body;

    if (!title || !backgroundUrl || !backgroundWidth || !backgroundHeight) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
    }

    const map = await prisma.map.create({
      data: {
        title,
        backgroundUrl,
        backgroundWidth: Number(backgroundWidth),
        backgroundHeight: Number(backgroundHeight),
      },
      include: { pins: true },
    });

    return NextResponse.json(map, { status: 201 });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: "Failed to create map" }, { status: 500 });
  }
}
