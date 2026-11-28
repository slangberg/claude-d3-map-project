"use client";

import { useRef, useState } from "react";
import { Button } from "@/components/ui/Button";
import { uploadAsset, type UploadedAsset } from "@/lib/uploadAsset";

interface BackgroundUploaderProps {
  onUpload: (result: UploadedAsset) => void;
}

export function BackgroundUploader({ onUpload }: BackgroundUploaderProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [progress, setProgress] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const uploading = progress !== null;

  const handleFile = async (file: File) => {
    setError(null);
    setProgress(0);
    try {
      onUpload(await uploadAsset(file, "background", setProgress));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Upload failed");
    } finally {
      setProgress(null);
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
        {uploading ? `Uploading… ${progress}%` : "Drop your map image here"}
      </p>
      <p className="text-[10px] uppercase tracking-widest text-zinc-600 mt-1">PNG · JPG · SVG · WebP — up to 20 MB</p>
      {error && <p className="mt-2 text-xs text-red-400">{error}</p>}
      <Button variant="secondary" size="sm" className="mt-4" disabled={uploading}>
        Browse files
      </Button>
    </div>
  );
}
