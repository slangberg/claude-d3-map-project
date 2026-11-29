import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { deleteUnreferencedAssets, findReadyAsset } from "@/lib/assets";
import { findOwnedMap, findOwnedPin, getCurrentUser, notFound, unauthorized } from "@/lib/authz";

const optionalString = (v: unknown) => (typeof v === "string" ? v : undefined);
const optionalAnchor = (v: unknown) => (v === "bottom" || v === "center" ? v : undefined);
const optionalNumber = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? v : undefined);

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return unauthorized();

  try {
    const body = await req.json();
    const xPercent = optionalNumber(body.xPercent);
    const yPercent = optionalNumber(body.yPercent);
    if (xPercent === undefined || yPercent === undefined) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
    }

    const map = await findOwnedMap(body.mapId, user.id);
    if (!map) return notFound();

    const iconUrl = body.iconUrl ?? null;
    if (iconUrl !== null && !(await findReadyAsset(iconUrl, "icon", user.id))) {
      return NextResponse.json({ error: "Invalid icon" }, { status: 400 });
    }

    const count = await prisma.pin.count({ where: { mapId: map.id } });
    const pin = await prisma.pin.create({
      data: {
        mapId: map.id,
        xPercent,
        yPercent,
        title: optionalString(body.title) || "New Pin",
        content: optionalString(body.content) ?? "",
        iconUrl,
        iconAnchor: optionalAnchor(body.iconAnchor),
        category: optionalString(body.category) ?? "",
        color: optionalString(body.color) || "#ef4444",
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
  const user = await getCurrentUser();
  if (!user) return unauthorized();

  try {
    const { id, ...data } = await req.json();
    const existing = await findOwnedPin(id, user.id);
    if (!existing) return notFound();

    const changingIcon = "iconUrl" in data;
    if (changingIcon && data.iconUrl != null && !(await findReadyAsset(data.iconUrl, "icon", user.id))) {
      return NextResponse.json({ error: "Invalid icon" }, { status: 400 });
    }

    // Only these fields can change; mapId, order and ids can't be set here.
    const pin = await prisma.pin.update({
      where: { id: existing.id },
      data: {
        xPercent: optionalNumber(data.xPercent),
        yPercent: optionalNumber(data.yPercent),
        title: optionalString(data.title),
        content: optionalString(data.content),
        category: optionalString(data.category),
        color: optionalString(data.color),
        iconAnchor: optionalAnchor(data.iconAnchor),
        ...(changingIcon && { iconUrl: data.iconUrl ?? null }),
      },
    });

    if (existing.iconUrl && existing.iconUrl !== pin.iconUrl) {
      await deleteUnreferencedAssets([existing.iconUrl]);
    }
    return NextResponse.json(pin);
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: "Failed to update pin" }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  const user = await getCurrentUser();
  if (!user) return unauthorized();

  const id = new URL(req.url).searchParams.get("id");
  const existing = await findOwnedPin(id, user.id);
  if (!existing) return notFound();

  await prisma.pin.delete({ where: { id: existing.id } });
  await deleteUnreferencedAssets([existing.iconUrl]);
  return new NextResponse(null, { status: 204 });
}
