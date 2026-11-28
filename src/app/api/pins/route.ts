import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { deleteUnreferencedAssets, findReadyAsset } from "@/lib/assets";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { mapId, xPercent, yPercent, title, content, iconUrl, category, color } = body;

    if (!mapId || xPercent == null || yPercent == null) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
    }
    if (iconUrl != null && !(await findReadyAsset(iconUrl, "icon"))) {
      return NextResponse.json({ error: "Invalid icon" }, { status: 400 });
    }

    const count = await prisma.pin.count({ where: { mapId } });
    const pin = await prisma.pin.create({
      data: {
        mapId,
        xPercent: Number(xPercent),
        yPercent: Number(yPercent),
        title: title || "New Pin",
        content: content || "",
        iconUrl: iconUrl ?? null,
        category: category || "",
        color: color || "#ef4444",
        order: count,
      },
    });

    return NextResponse.json(pin, { status: 201 });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: "Failed to create pin" }, { status: 500 });
  }
}

export async function PUT(req: Request) {
  try {
    const body = await req.json();
    const { id, ...data } = body;

    if (!id) {
      return NextResponse.json({ error: "Missing pin id" }, { status: 400 });
    }

    const changingIcon = "iconUrl" in data;
    if (changingIcon && data.iconUrl != null && !(await findReadyAsset(data.iconUrl, "icon"))) {
      return NextResponse.json({ error: "Invalid icon" }, { status: 400 });
    }
    const previous = changingIcon
      ? await prisma.pin.findUnique({ where: { id }, select: { iconUrl: true } })
      : null;

    const pin = await prisma.pin.update({
      where: { id },
      data: {
        ...(data.xPercent != null && { xPercent: Number(data.xPercent) }),
        ...(data.yPercent != null && { yPercent: Number(data.yPercent) }),
        ...(data.title != null && { title: data.title }),
        ...(data.content != null && { content: data.content }),
        ...("iconUrl" in data && { iconUrl: data.iconUrl }),
        ...(data.category != null && { category: data.category }),
        ...(data.color != null && { color: data.color }),
      },
    });

    if (previous?.iconUrl && previous.iconUrl !== pin.iconUrl) {
      await deleteUnreferencedAssets([previous.iconUrl]);
    }
    return NextResponse.json(pin);
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: "Failed to update pin" }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");

    if (!id) {
      return NextResponse.json({ error: "Missing pin id" }, { status: 400 });
    }

    const pin = await prisma.pin.delete({ where: { id } });
    await deleteUnreferencedAssets([pin.iconUrl]);
    return new NextResponse(null, { status: 204 });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: "Failed to delete pin" }, { status: 500 });
  }
}
