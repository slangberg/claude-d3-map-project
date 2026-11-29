"use client";

import { useRef, useState, useCallback } from "react";
import { MapData, PinData } from "@/types";
import { useD3Zoom } from "@/hooks/useD3Zoom";
import { pinSizeVars } from "@/components/ui/PinGraphic";
import { PinOverlay } from "./PinOverlay";
import { Tooltip } from "./Tooltip";
import { PinListPanel } from "../editor/PinListPanel";

interface ActiveTooltip {
  pin: PinData;
  svgX: number;
  svgY: number;
  x: number;
  y: number;
}

interface ViewerCanvasProps {
  map: MapData;
  /** Show the small "Pinscape" mark (embeds only) */
  showBrand?: boolean;
}

export function ViewerCanvas({ map, showBrand = false }: ViewerCanvasProps) {
  const svgRef = useRef<SVGSVGElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [activeTooltip, setActiveTooltip] = useState<ActiveTooltip | null>(null);
  const [grabbing, setGrabbing] = useState(false);
  const visiblePins = map.pins;

  const computeScreenPos = useCallback(
    (svgX: number, svgY: number): { x: number; y: number } | null => {
      if (!svgRef.current || !containerRef.current) return null;
      const pt = svgRef.current.createSVGPoint();
      pt.x = svgX;
      pt.y = svgY;
      const zoomGroup = svgRef.current.querySelector<SVGGElement>("#zoom-group");
      const ctm = (zoomGroup ?? svgRef.current).getScreenCTM();
      if (!ctm) return null;
      const screenPt = pt.matrixTransform(ctm);
      const rect = containerRef.current.getBoundingClientRect();
      return { x: screenPt.x - rect.left, y: screenPt.y - rect.top };
    },
    []
  );

  const { zoomIn, zoomOut, resetZoom, pan, centerOn } = useD3Zoom(svgRef, {
    onTransformChange: () => {
      setActiveTooltip((prev) => {
        if (!prev) return null;
        const pos = computeScreenPos(prev.svgX, prev.svgY);
        if (!pos) return prev;
        return { ...prev, x: pos.x, y: pos.y };
      });
    },
  });

  const handlePinClick = (pin: PinData, svgX: number, svgY: number) => {
    const pos = computeScreenPos(svgX, svgY);
    if (!pos) return;
    setActiveTooltip((prev) =>
      prev?.pin.id === pin.id ? null : { pin, svgX, svgY, x: pos.x, y: pos.y }
    );
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    switch (e.key) {
      case "+":
      case "=":
        e.preventDefault();
        zoomIn();
        break;
      case "-":
        e.preventDefault();
        zoomOut();
        break;
      case "0":
        e.preventDefault();
        resetZoom();
        break;
      case "ArrowUp":
        e.preventDefault();
        pan(0, -50);
        break;
      case "ArrowDown":
        e.preventDefault();
        pan(0, 50);
        break;
      case "ArrowLeft":
        e.preventDefault();
        pan(-50, 0);
        break;
      case "ArrowRight":
        e.preventDefault();
        pan(50, 0);
        break;
      case "Escape":
        setActiveTooltip(null);
        break;
    }
  };

  return (
    <div
      ref={containerRef}
      className="relative w-full h-full overflow-hidden bg-zinc-950 outline-none"
      style={{ cursor: grabbing ? "grabbing" : "grab", ...pinSizeVars(map) }}
      onPointerDown={() => setGrabbing(true)}
      onPointerUp={() => setGrabbing(false)}
      onPointerLeave={() => setGrabbing(false)}
      tabIndex={0}
      onKeyDown={handleKeyDown}
      aria-label="Interactive map. Use +/- to zoom, arrow keys to pan, Escape to close tooltips."
      role="application"
    >
      <svg
        ref={svgRef}
        viewBox={`0 0 ${map.backgroundWidth} ${map.backgroundHeight}`}
        width="100%"
        height="100%"
        style={{ display: "block" }}
      >
        <g id="zoom-group">
          <image
            href={map.backgroundUrl}
            x={0}
            y={0}
            width={map.backgroundWidth}
            height={map.backgroundHeight}
            preserveAspectRatio="xMidYMid meet"
          />
          <PinOverlay
            pins={visiblePins}
            mapWidth={map.backgroundWidth}
            mapHeight={map.backgroundHeight}
            activePinId={activeTooltip?.pin.id ?? null}
            onPinClick={handlePinClick}
          />
        </g>
      </svg>

      <PinListPanel
        pins={map.pins}
        selectedPinId={activeTooltip?.pin.id ?? null}
        onPinSelect={(id) => {
          const pin = map.pins.find((p) => p.id === id);
          if (!pin) return;
          const svgX = (pin.xPercent / 100) * map.backgroundWidth;
          const svgY = (pin.yPercent / 100) * map.backgroundHeight;
          centerOn(svgX, svgY);
          handlePinClick(pin, svgX, svgY);
        }}
      />

      {activeTooltip && (
        <Tooltip
          pin={activeTooltip.pin}
          x={activeTooltip.x}
          y={activeTooltip.y}
          onClose={() => setActiveTooltip(null)}
        />
      )}


      {/* Brand mark */}
      {showBrand && (
        <a
          href="https://www.pinscape.io"
          target="_blank"
          rel="noopener noreferrer"
          className="absolute bottom-3 left-3 text-[10px] tracking-wide text-white/70 hover:text-white hover:underline [text-shadow:0_1px_2px_rgba(0,0,0,0.6)]"
        >
          Pinscape
        </a>
      )}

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
