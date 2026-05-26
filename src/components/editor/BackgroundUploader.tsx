"use client";

import { useRef, useState } from "react";
import { Button } from "@/components/ui/Button";

interface UploadResult {
  url: string;
  width: number;
  height: number;
}

interface BackgroundUploaderProps {
  onUpload: (result: UploadResult) => void;
}

export function BackgroundUploader({ onUpload }: BackgroundUploaderProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleFile = async (file: File) => {
    setError(null);
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      const res = await fetch("/api/upload/background", {
        method: "POST",
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Upload failed");
      onUpload(data);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Upload failed");
    } finally {
      setUploading(false);
    }
  };

  const onDrop = (e: React.DragEvent) => {
    e.preventDefault();
    const file = e.dataTransfer.files[0];
    if (file) handleFile(file);
  };

  return (
    <div
      className="flex flex-col items-center justify-center border-2 border-dashed border-zinc-700 p-12 text-center hover:border-blue-500 transition-colors cursor-pointer bg-zinc-900"
      onDrop={onDrop}
      onDragOver={(e) => e.preventDefault()}
      onClick={() => inputRef.current?.click()}
    >
      <input
        ref={inputRef}
        type="file"
        accept="image/png,image/jpeg,image/jpg,image/svg+xml,image/webp"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) handleFile(file);
        }}
      />
      <div className="text-4xl mb-3">🗺️</div>
      <p className="text-zinc-200 font-bold uppercase tracking-wide">
        {uploading ? "Uploading..." : "Drop your map image here"}
      </p>
      <p className="text-[10px] uppercase tracking-widest text-zinc-600 mt-1">PNG · JPG · SVG · WebP — up to 20 MB</p>
      {error && <p className="mt-2 text-xs text-red-400">{error}</p>}
      <Button variant="secondary" size="sm" className="mt-4" disabled={uploading}>
        Browse files
      </Button>
    </div>
  );
}
