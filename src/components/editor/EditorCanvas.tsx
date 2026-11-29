"use client";

import { useRef, useState } from "react";

import { pointer } from "d3-selection";
import { PinData } from "@/types";
import { pinSizeVars } from "@/components/ui/PinGraphic";
import { PinMarker } from "./PinMarker";
import { PinListPanel } from "./PinListPanel";
import { useD3Zoom } from "@/hooks/useD3Zoom";

interface EditorCanvasProps {
  backgroundUrl: string;
  backgroundWidth: number;
  backgroundHeight: number;
  pinSize: number;
  pinMaxSize: number;
  pins: PinData[];
  selectedPinId: string | null;
  movingPinId: string | null;
  onCanvasClick: (xPercent: number, yPercent: number) => void;
  onPinSelect: (id: string) => void;
  onPinDragEnd: (id: string, xPercent: number, yPercent: number) => void;
}

export function EditorCanvas({
  backgroundUrl,
  backgroundWidth,
  backgroundHeight,
  pinSize,
  pinMaxSize,
  pins,
  selectedPinId,
  movingPinId,
  onCanvasClick,
  onPinSelect,
  onPinDragEnd,
}: EditorCanvasProps) {
  const svgRef = useRef<SVGSVGElement>(null);
  const [grabbing, setGrabbing] = useState(false);
  const { zoomIn, zoomOut, resetZoom, centerOn } = useD3Zoom(svgRef);

  const handleSvgClick = (e: React.MouseEvent<SVGSVGElement>) => {
    const zoomGroup = svgRef.current?.querySelector<SVGGElement>("#zoom-group");
    if (!zoomGroup) return;

    // Screen → content coords via the group's CTM (accounts for viewBox,
    // preserveAspectRatio letterboxing, and the d3 zoom transform)
    const [contentX, contentY] = pointer(e, zoomGroup);

    const xPercent = (contentX / backgroundWidth) * 100;
    const yPercent = (contentY / backgroundHeight) * 100;
    onCanvasClick(xPercent, yPercent);
  };

  return (
    <div
      className="flex-1 overflow-hidden bg-zinc-950 relative"
      style={{
        cursor: grabbing ? "grabbing" : movingPinId ? "default" : "crosshair",
        ...pinSizeVars({ pinSize, pinMaxSize }),
      }}
      onPointerDown={() => setGrabbing(true)}
      onPointerUp={() => setGrabbing(false)}
      onPointerLeave={() => setGrabbing(false)}
    >
      <svg
        ref={svgRef}
        viewBox={`0 0 ${backgroundWidth} ${backgroundHeight}`}
        width="100%"
        height="100%"
        style={{ display: "block" }}
        onClick={handleSvgClick}
      >
        <g id="zoom-group">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <image
            href={backgroundUrl}
            x={0}
            y={0}
            width={backgroundWidth}
            height={backgroundHeight}
            preserveAspectRatio="xMidYMid meet"
          />
          {/* Moving pin renders last so it sits above the others */}
          {[...pins]
            .sort((a, b) => Number(a.id === movingPinId) - Number(b.id === movingPinId))
            .map((pin) => (
            <PinMarker
              key={pin.id}
              pin={pin}
              svgRef={svgRef}
              mapWidth={backgroundWidth}
              mapHeight={backgroundHeight}
              isSelected={pin.id === selectedPinId}
              mode={!movingPinId ? "normal" : pin.id === movingPinId ? "moving" : "locked"}
              onSelect={onPinSelect}
              onDragEnd={onPinDragEnd}
            />
          ))}
        </g>
      </svg>

      <PinListPanel
        pins={pins}
        selectedPinId={selectedPinId}
        onPinSelect={(id) => {
          onPinSelect(id);
          const pin = pins.find((p) => p.id === id);
          if (pin) {
            centerOn(
              (pin.xPercent / 100) * backgroundWidth,
              (pin.yPercent / 100) * backgroundHeight
            );
          }
        }}
      />

      {/* Zoom controls */}
      <div className="absolute bottom-4 right-4 flex flex-col gap-1">
        <button
          onClick={zoomIn}
          className="w-8 h-8 bg-zinc-800 border-2 border-zinc-700 text-zinc-300 font-bold hover:bg-zinc-700 hover:border-zinc-500 text-sm leading-none flex items-center justify-center transition-colors shadow-lg"
          aria-label="Zoom in"
        >
          +
        </button>
        <button
          onClick={resetZoom}
          className="w-8 h-8 bg-zinc-800 border-2 border-zinc-700 text-zinc-300 text-xs hover:bg-zinc-700 hover:border-zinc-500 flex items-center justify-center transition-colors shadow-lg"
          aria-label="Reset zoom"
        >
          ⊙
        </button>
        <button
          onClick={zoomOut}
          className="w-8 h-8 bg-zinc-800 border-2 border-zinc-700 text-zinc-300 font-bold hover:bg-zinc-700 hover:border-zinc-500 text-sm leading-none flex items-center justify-center transition-colors shadow-lg"
          aria-label="Zoom out"
        >
          −
        </button>
      </div>
    </div>
  );
}
