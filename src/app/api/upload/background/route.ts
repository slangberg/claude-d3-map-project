import { NextResponse } from "next/server";
import sizeOf from "image-size";
import { saveUploadedFile } from "@/lib/uploadFile";

const ALLOWED_TYPES = ["image/png", "image/jpeg", "image/jpg", "image/svg+xml", "image/webp"];
const MAX_SIZE = 20 * 1024 * 1024; // 20MB

export async function POST(req: Request) {
  try {
    const formData = await req.formData();
    const file = formData.get("file") as File | null;

    if (!file) {
      return NextResponse.json({ error: "No file provided" }, { status: 400 });
    }
    if (!ALLOWED_TYPES.includes(file.type)) {
      return NextResponse.json({ error: "Invalid file type. Use PNG, JPG, SVG, or WebP." }, { status: 400 });
    }
    if (file.size > MAX_SIZE) {
      return NextResponse.json({ error: "File too large (max 20MB)" }, { status: 400 });
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const url = await saveUploadedFile(file, "backgrounds");

    let width = 1200;
    let height = 800;

    if (file.type !== "image/svg+xml") {
      const dims = sizeOf(buffer);
      width = dims.width ?? 1200;
      height = dims.height ?? 800;
    } else {
      // Parse SVG viewBox or width/height attributes
      const svgText = buffer.toString("utf-8");
      const viewBoxMatch = svgText.match(/viewBox=["'][\d.]+ [\d.]+ ([\d.]+) ([\d.]+)["']/);
      if (viewBoxMatch) {
        width = Math.round(parseFloat(viewBoxMatch[1]));
        height = Math.round(parseFloat(viewBoxMatch[2]));
      } else {
        const wMatch = svgText.match(/\bwidth=["']([\d.]+)/);
        const hMatch = svgText.match(/\bheight=["']([\d.]+)/);
        if (wMatch) width = Math.round(parseFloat(wMatch[1]));
        if (hMatch) height = Math.round(parseFloat(hMatch[1]));
      }
    }

    return NextResponse.json({ url, width, height });
  } catch (err) {
    console.error("Upload error:", err);
    return NextResponse.json({ error: "Upload failed" }, { status: 500 });
  }
}
