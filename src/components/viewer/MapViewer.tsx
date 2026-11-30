"use client";

import { MapData } from "@/types";
import { Kbd } from "@/components/ui/kbd";
import { ViewerCanvas } from "./ViewerCanvas";

interface MapViewerProps {
  map: MapData;
  isEmbed?: boolean;
}

export function MapViewer({ map, isEmbed = false }: MapViewerProps) {
  return (
    <div className={`flex flex-col ${isEmbed ? "h-screen" : "h-full"}`}>
      {!isEmbed && (
        <div className="flex shrink-0 flex-wrap items-center justify-center gap-x-3 gap-y-1 border-b bg-card/50 px-4 py-1.5 text-xs text-muted-foreground">
          <span>Scroll or pinch to zoom</span>
          <span aria-hidden>·</span>
          <span>Click pins for details</span>
          <span aria-hidden className="hidden sm:inline">·</span>
          <span className="hidden items-center gap-1 sm:flex">
            <Kbd>+</Kbd>
            <Kbd>−</Kbd> zoom, <Kbd>←</Kbd>
            <Kbd>→</Kbd> pan
          </span>
        </div>
      )}
      <div className="min-h-0 flex-1">
        <ViewerCanvas map={map} showBrand={isEmbed} />
      </div>
    </div>
  );
}
