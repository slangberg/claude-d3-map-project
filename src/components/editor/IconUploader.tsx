"use client";

import { useRef, useState } from "react";
import { LayoutGridIcon, UploadIcon, XIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { uploadAsset } from "@/lib/uploadAsset";
import { GalleryIcon, IconIndex, IconStyle, iconLabel, parseIconRef } from "@/lib/materialIcons";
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
  /** Start with the gallery open (Storybook) */
  defaultGalleryOpen?: boolean;
  /** Override the gallery icon loader (Storybook) */
  loadIcons?: (style: IconStyle) => Promise<IconIndex>;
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
  defaultGalleryOpen = false,
  loadIcons,
}: IconUploaderProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [galleryOpen, setGalleryOpen] = useState(defaultGalleryOpen);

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
      <div className="flex items-center gap-2">
        {/* Preview tile */}
        <div className="flex size-9 shrink-0 items-center justify-center rounded-lg border bg-muted/50">
          {iconBody ? (
            <svg
              viewBox="0 0 24 24"
              className="size-6"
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
            <img src={currentIconUrl} alt="Pin icon" className="size-6 object-contain" />
          ) : (
            <svg viewBox="-14 -14 28 28" className="size-5" aria-hidden>
              <circle r={12} fill={color} stroke={outlineColor ?? "none"} strokeWidth={2} />
              <circle r={3} fill="white" />
            </svg>
          )}
        </div>
        <span className="min-w-0 flex-1 truncate text-sm capitalize">{caption}</span>
        <Button
          variant={galleryOpen ? "secondary" : "outline"}
          size="sm"
          onClick={() => setGalleryOpen((v) => !v)}
          aria-expanded={galleryOpen}
        >
          <LayoutGridIcon /> {galleryOpen ? "Close" : "Browse"}
        </Button>
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              variant="outline"
              size="icon-sm"
              disabled={uploading}
              onClick={() => inputRef.current?.click()}
              aria-label="Upload your own SVG icon"
            >
              {uploading ? <Spinner /> : <UploadIcon />}
            </Button>
          </TooltipTrigger>
          <TooltipContent>Upload your own SVG</TooltipContent>
        </Tooltip>
        {hasIcon && (
          <Tooltip>
            <TooltipTrigger asChild>
              <Button variant="ghost" size="icon-sm" onClick={onClear} aria-label="Remove icon">
                <XIcon />
              </Button>
            </TooltipTrigger>
            <TooltipContent>Use default pin</TooltipContent>
          </Tooltip>
        )}
      </div>
      {error && <p className="text-sm text-destructive">{error}</p>}
      {galleryOpen && (
        <IconGallery color={color} selected={parseIconRef(iconName)} onPick={onPickGallery} load={loadIcons} />
      )}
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
