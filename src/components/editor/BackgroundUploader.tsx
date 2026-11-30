"use client";

import { useRef, useState } from "react";
import { ImageUpIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { cn } from "@/lib/utils";
import { uploadAsset, type UploadedAsset } from "@/lib/uploadAsset";

interface BackgroundUploaderProps {
  onUpload: (result: UploadedAsset) => void;
}

/** Drag-and-drop (or browse) uploader for a map's background image. */
export function BackgroundUploader({ onUpload }: BackgroundUploaderProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [progress, setProgress] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState(false);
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

  return (
    <div
      role="button"
      tabIndex={0}
      aria-label="Upload a map image"
      aria-busy={uploading}
      className={cn(
        "relative flex cursor-pointer flex-col items-center justify-center gap-3 overflow-hidden rounded-xl border-2 border-dashed bg-card/50 px-6 py-14 text-center transition-colors outline-none hover:border-primary/60 hover:bg-card focus-visible:ring-3 focus-visible:ring-ring/50",
        dragOver && "border-primary bg-primary/5",
        uploading && "pointer-events-none",
      )}
      onDrop={(e) => {
        e.preventDefault();
        setDragOver(false);
        const file = e.dataTransfer.files[0];
        if (file) handleFile(file);
      }}
      onDragOver={(e) => {
        e.preventDefault();
        setDragOver(true);
      }}
      onDragLeave={() => setDragOver(false)}
      onClick={() => inputRef.current?.click()}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          inputRef.current?.click();
        }
      }}
    >
      <input
        ref={inputRef}
        type="file"
        accept="image/png,image/jpeg,image/jpg,image/svg+xml,image/webp"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) handleFile(file);
          e.target.value = "";
        }}
      />
      <div className="flex size-12 items-center justify-center rounded-xl bg-primary/15 text-primary">
        {uploading ? <Spinner className="size-5" /> : <ImageUpIcon className="size-6" />}
      </div>
      <div>
        <p className="font-medium">
          {uploading ? `Uploading… ${progress}%` : dragOver ? "Drop to upload" : "Drop your map image here"}
        </p>
        <p className="mt-1 text-sm text-muted-foreground">PNG, JPG, SVG or WebP, up to 20 MB</p>
      </div>
      {error && <p className="text-sm text-destructive">{error}</p>}
      <Button variant="outline" size="sm" disabled={uploading} tabIndex={-1}>
        Browse files
      </Button>
      {uploading && (
        <div className="absolute inset-x-0 bottom-0 h-1 bg-muted">
          <div className="h-full bg-primary transition-[width]" style={{ width: `${progress}%` }} />
        </div>
      )}
    </div>
  );
}
