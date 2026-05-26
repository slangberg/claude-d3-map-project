"use client";

import { useRef, useState } from "react";
import { Button } from "@/components/ui/Button";

interface IconUploaderProps {
  currentIconUrl: string | null;
  onUpload: (url: string) => void;
  onClear: () => void;
}

export function IconUploader({ currentIconUrl, onUpload, onClear }: IconUploaderProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleFile = async (file: File) => {
    setError(null);
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      const res = await fetch("/api/upload/icon", {
        method: "POST",
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Upload failed");
      onUpload(data.url);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Upload failed");
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="flex flex-col gap-2">
      <p className="text-[10px] font-bold uppercase tracking-widest text-zinc-500">Pin Icon (SVG)</p>
      <div className="flex items-center gap-2">
        {currentIconUrl ? (
          <>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={currentIconUrl}
              alt="Pin icon"
              className="w-8 h-8 border-2 border-zinc-700"
            />
            <Button variant="ghost" size="sm" onClick={onClear}>
              Remove
            </Button>
          </>
        ) : (
          <span className="text-xs text-zinc-500">Default pin</span>
        )}
        <Button
          variant="secondary"
          size="sm"
          disabled={uploading}
          onClick={() => inputRef.current?.click()}
        >
          {uploading ? "Uploading..." : currentIconUrl ? "Replace" : "Upload SVG"}
        </Button>
      </div>
      {error && <p className="text-xs text-red-400">{error}</p>}
      <input
        ref={inputRef}
        type="file"
        accept="image/svg+xml"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) handleFile(file);
        }}
      />
    </div>
  );
}
