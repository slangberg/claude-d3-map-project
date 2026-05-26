import { NextResponse } from "next/server";
import { saveUploadedFile } from "@/lib/uploadFile";

const MAX_SIZE = 2 * 1024 * 1024; // 2MB

export async function POST(req: Request) {
  try {
    const formData = await req.formData();
    const file = formData.get("file") as File | null;

    if (!file) {
      return NextResponse.json({ error: "No file provided" }, { status: 400 });
    }
    if (file.type !== "image/svg+xml") {
      return NextResponse.json({ error: "Only SVG files are accepted for pin icons." }, { status: 400 });
    }
    if (file.size > MAX_SIZE) {
      return NextResponse.json({ error: "File too large (max 2MB)" }, { status: 400 });
    }

    const url = await saveUploadedFile(file, "icons");
    return NextResponse.json({ url });
  } catch (err) {
    console.error("Icon upload error:", err);
    return NextResponse.json({ error: "Upload failed" }, { status: 500 });
  }
}
