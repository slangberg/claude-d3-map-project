import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/authz";
import { isValidKey, readLocalObject, storageDriver, writeLocalObject } from "@/lib/storage";

/**
 * Stand-in for R2 during local development: accepts the browser's PUT and
 * serves files back. Returns 404 whenever R2 is configured.
 */

type Params = { params: Promise<{ key: string[] }> };

async function resolveKey(params: Params["params"]): Promise<string | null> {
  if (storageDriver() !== "local") return null;
  const key = (await params).key.join("/");
  return isValidKey(key) ? key : null;
}

export async function PUT(req: Request, { params }: Params) {
  const key = await resolveKey(params);
  if (!key) return NextResponse.json({ error: "Not found" }, { status: 404 });

  // Like a presigned URL: only the uploader may write an upload that was
  // presigned (and not yet completed), with the declared content type.
  const user = await getCurrentUser();
  const asset = await prisma.asset.findUnique({ where: { key } });
  if (!user || !asset || asset.status !== "pending" || asset.userId !== user.id) {
    return NextResponse.json({ error: "Upload not allowed" }, { status: 403 });
  }
  if (req.headers.get("content-type") !== asset.contentType) {
    return NextResponse.json({ error: "Content-Type mismatch" }, { status: 400 });
  }

  await writeLocalObject(key, Buffer.from(await req.arrayBuffer()));
  return new NextResponse(null, { status: 200 });
}

export async function GET(_req: Request, { params }: Params) {
  const key = await resolveKey(params);
  if (!key) return new NextResponse("Not found", { status: 404 });

  const asset = await prisma.asset.findUnique({ where: { key } });
  const file = asset?.status === "ready" ? await readLocalObject(key) : null;
  if (!asset || !file) return new NextResponse("Not found", { status: 404 });

  return new NextResponse(new Uint8Array(file), {
    headers: {
      "Content-Type": asset.contentType,
      "Cache-Control": "public, max-age=31536000, immutable",
      // Same sandboxing the CDN applies in production.
      "Content-Security-Policy": "default-src 'none'; img-src data:; style-src 'unsafe-inline'; sandbox",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
