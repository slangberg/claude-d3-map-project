"use client";

import { MapData } from "@/types";
import { ViewerCanvas } from "./ViewerCanvas";

interface MapViewerProps {
  map: MapData;
  isEmbed?: boolean;
}

export function MapViewer({ map, isEmbed = false }: MapViewerProps) {
  return (
    <div className={`flex flex-col ${isEmbed ? "h-screen" : "h-full"}`}>
      {!isEmbed && (
        <div className="px-4 py-2 bg-zinc-900 border-b border-zinc-800 text-zinc-500 text-xs text-center">
          Scroll or pinch to zoom · Click pins for details · +/- and arrow keys also work
        </div>
      )}
      <div className="flex-1 min-h-0">
        <ViewerCanvas map={map} showBrand={isEmbed} />
      </div>
    </div>
  );
}
