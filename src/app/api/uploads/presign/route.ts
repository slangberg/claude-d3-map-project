import { NextResponse } from "next/server";
import { v4 as uuidv4 } from "uuid";
import { prisma } from "@/lib/prisma";
import { getCurrentUser, unauthorized } from "@/lib/authz";
import { presignUpload } from "@/lib/storage";
import { isAssetKind, UPLOAD_RULES } from "@/lib/uploads";

/**
 * Step 1 of an upload: validate what the browser wants to upload, record a
 * pending Asset, and return a short-lived URL to PUT the file to.
 */
export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return unauthorized();

  try {
    const { kind, contentType, size } = await req.json();

    if (!isAssetKind(kind)) {
      return NextResponse.json({ error: "Invalid upload kind" }, { status: 400 });
    }
    const rules = UPLOAD_RULES[kind];
    const ext = rules.types[contentType];
    if (!ext) {
      const allowed = Object.values(rules.types).map((e) => e.toUpperCase()).join(", ");
      return NextResponse.json({ error: `Invalid file type. Use ${allowed}.` }, { status: 400 });
    }
    if (!Number.isInteger(size) || size <= 0 || size > rules.maxBytes) {
      return NextResponse.json(
        { error: `File too large (max ${rules.maxBytes / 1024 / 1024} MB)` },
        { status: 400 },
      );
    }

    const key = `${kind}s/${uuidv4()}.${ext}`;
    const asset = await prisma.asset.create({ data: { key, kind, contentType, size, userId: user.id } });
    const upload = await presignUpload(key, contentType, size);

    return NextResponse.json({ assetId: asset.id, ...upload });
  } catch (err) {
    console.error("Presign error:", err);
    return NextResponse.json({ error: "Could not start upload" }, { status: 500 });
  }
}
