"use client";

import { useRef, useState } from "react";
import { Button } from "@/components/ui/Button";
import { uploadAsset } from "@/lib/uploadAsset";
import { GalleryIcon, iconLabel, parseIconRef } from "@/lib/materialIcons";
import { IconGallery } from "./IconGallery";

interface IconUploaderProps {
  /** Uploaded custom SVG (keeps its own colours) */
  currentIconUrl: string | null;
  /** Gallery icon ref like "filled/park" and its markup (drawn in the pin colour) */
  iconName: string | null;
  iconBody: string | null;
  /** Pin colour, used to preview the default pin and gallery icons */
  color: string;
  /** Outline for the preview (null = none) */
  outlineColor: string | null;
  onUpload: (url: string) => void;
  onPickGallery: (icon: GalleryIcon) => void;
  onClear: () => void;
}

export function IconUploader({
  currentIconUrl,
  iconName,
  iconBody,
  color,
  outlineColor,
  onUpload,
  onPickGallery,
  onClear,
}: IconUploaderProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [galleryOpen, setGalleryOpen] = useState(false);

  const handleFile = async (file: File) => {
    setError(null);
    setUploading(true);
    try {
      const { url } = await uploadAsset(file, "icon");
      onUpload(url);
      setGalleryOpen(false);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Upload failed");
    } finally {
      setUploading(false);
    }
  };

  const hasIcon = !!(iconName || currentIconUrl);
  const caption = iconName
    ? iconLabel(parseIconRef(iconName)?.name ?? iconName)
    : currentIconUrl
      ? "Custom icon"
      : "Default pin";

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-baseline justify-between gap-2">
        <p className="text-[10px] font-bold uppercase tracking-widest text-zinc-300">Pin Icon</p>
        <span className="text-[10px] uppercase tracking-widest text-zinc-400 truncate">{caption}</span>
      </div>
      <div className="flex items-stretch gap-2">
        {/* Preview tile */}
        <div className="w-9 h-9 shrink-0 border-2 border-zinc-700 bg-zinc-800 flex items-center justify-center">
          {iconBody ? (
            <svg
              viewBox="0 0 24 24"
              className="w-6 h-6"
              fill="currentColor"
              stroke={outlineColor ?? "none"}
              strokeWidth={2}
              strokeLinejoin="round"
              paintOrder="stroke"
              style={{ color, overflow: "visible" }}
              aria-hidden
              dangerouslySetInnerHTML={{ __html: iconBody }}
            />
          ) : currentIconUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={currentIconUrl} alt="Pin icon" className="w-6 h-6 object-contain" />
          ) : (
            <svg viewBox="-14 -14 28 28" className="w-5 h-5" aria-hidden>
              <circle r={12} fill={color} stroke={outlineColor ?? "none"} strokeWidth={2} />
              <circle r={3} fill="white" />
            </svg>
          )}
        </div>
        <Button
          variant={galleryOpen ? "primary" : "secondary"}
          size="sm"
          className="flex-1 min-w-0 whitespace-nowrap"
          onClick={() => setGalleryOpen((v) => !v)}
          aria-expanded={galleryOpen}
        >
          {galleryOpen ? "Close" : "Browse icons"}
        </Button>
        <button
          type="button"
          disabled={uploading}
          onClick={() => inputRef.current?.click()}
          className="w-9 shrink-0 border-2 border-zinc-600 bg-zinc-800 text-zinc-300 hover:bg-zinc-700 hover:border-zinc-500 disabled:opacity-40 transition-colors text-sm leading-none"
          aria-label="Upload your own SVG icon"
          title={uploading ? "Uploading…" : "Upload your own SVG"}
        >
          {uploading ? "…" : "↑"}
        </button>
        {hasIcon && (
          <button
            type="button"
            onClick={onClear}
            className="w-9 shrink-0 border-2 border-zinc-700 text-zinc-300 hover:text-red-400 hover:border-red-400/60 transition-colors text-base leading-none"
            aria-label="Remove icon"
            title="Use default pin"
          >
            &times;
          </button>
        )}
      </div>
      {error && <p className="text-xs text-red-400">{error}</p>}
      {galleryOpen && <IconGallery color={color} selected={parseIconRef(iconName)} onPick={onPickGallery} />}
      <input
        ref={inputRef}
        type="file"
        accept="image/svg+xml"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) handleFile(file);
          e.target.value = "";
        }}
      />
    </div>
  );
}
