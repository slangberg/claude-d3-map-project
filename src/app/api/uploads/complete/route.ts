import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser, unauthorized } from "@/lib/authz";
import { deleteObjects, publicUrl, readObject } from "@/lib/storage";
import { imageDimensions, matchesContentType, unsafeSvgReason, UPLOAD_RULES } from "@/lib/uploads";

/**
 * Step 3 of an upload: read the uploaded file back from storage, check it's
 * what was declared, record its dimensions, and mark the Asset ready.
 * Anything that fails validation is deleted.
 */
export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return unauthorized();

  const { assetId } = await req.json().catch(() => ({}));
  if (typeof assetId !== "string") {
    return NextResponse.json({ error: "Missing assetId" }, { status: 400 });
  }

  const asset = await prisma.asset.findUnique({ where: { id: assetId } });
  if (!asset || asset.userId !== user.id) {
    return NextResponse.json({ error: "Upload not found" }, { status: 404 });
  }
  if (asset.status === "ready") {
    return NextResponse.json({ url: publicUrl(asset.key), width: asset.width, height: asset.height });
  }

  const reject = async (error: string) => {
    await deleteObjects([asset.key]);
    await prisma.asset.delete({ where: { id: asset.id } });
    return NextResponse.json({ error }, { status: 400 });
  };

  try {
    const file = await readObject(asset.key);
    if (!file) {
      return NextResponse.json({ error: "File has not been uploaded yet" }, { status: 409 });
    }
    if (file.length > UPLOAD_RULES[asset.kind].maxBytes) {
      return await reject("File too large");
    }
    if (!matchesContentType(file, asset.contentType)) {
      return await reject("File contents don't match its type");
    }
    if (asset.contentType === "image/svg+xml") {
      const reason = unsafeSvgReason(file.toString("utf8"));
      if (reason) return await reject(reason);
    }

    const { width, height } = imageDimensions(file, asset.contentType);
    await prisma.asset.update({
      where: { id: asset.id },
      data: { status: "ready", size: file.length, width, height },
    });

    return NextResponse.json({ url: publicUrl(asset.key), width, height });
  } catch (err) {
    console.error("Upload completion error:", err);
    return await reject("Could not read the uploaded image");
  }
}
