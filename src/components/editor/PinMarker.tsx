"use client";

import { usePinDrag } from "@/hooks/usePinDrag";
import { PinData, iconOffsetY } from "@/types";

interface PinMarkerProps {
  pin: PinData;
  svgRef: React.RefObject<SVGSVGElement | null>;
  mapWidth: number;
  mapHeight: number;
  isSelected: boolean;
  /** normal: click to select · moving: draggable · locked: dimmed, inert */
  mode: "normal" | "moving" | "locked";
  onSelect: (id: string) => void;
  onDragEnd: (id: string, xPercent: number, yPercent: number) => void;
}

export function PinMarker({
  pin,
  svgRef,
  mapWidth,
  mapHeight,
  isSelected,
  mode,
  onSelect,
  onDragEnd,
}: PinMarkerProps) {
  const svgX = (pin.xPercent / 100) * mapWidth;
  const svgY = (pin.yPercent / 100) * mapHeight;

  const { onPointerDown, onPointerMove, onPointerUp } = usePinDrag({
    pinId: pin.id,
    onDragEnd,
    svgRef,
  });

  const moving = mode === "moving";
  const locked = mode === "locked";

  return (
    <g
      transform={`translate(${svgX}, ${svgY})`}
      data-pin-drag={moving ? "" : undefined}
      opacity={locked ? 0.3 : 1}
      style={{
        cursor: moving ? "move" : "pointer",
        pointerEvents: locked ? "none" : undefined,
        transition: "opacity 150ms",
      }}
      onPointerDown={moving ? onPointerDown : undefined}
      onPointerMove={moving ? onPointerMove : undefined}
      onPointerUp={moving ? onPointerUp : undefined}
      onClick={(e) => {
        e.stopPropagation();
        // Click fired at the end of a drag must not reset moving mode
        if (!moving) onSelect(pin.id);
      }}
    >
      {isSelected && (
        <circle
          r={22}
          fill="none"
          stroke={moving ? "#f59e0b" : "#3b82f6"}
          strokeWidth={2}
          strokeDasharray="4 2"
          opacity={0.8}
        />
      )}
      {pin.iconUrl ? (
        <>
          {/* Invisible hit area: the image itself ignores pointer events */}
          <rect x={-16} y={iconOffsetY(pin.iconAnchor)} width={32} height={32} fill="transparent" />
          <image
            href={pin.iconUrl}
            x={-16}
            y={iconOffsetY(pin.iconAnchor)}
            width={32}
            height={32}
            style={{ pointerEvents: "none" }}
          />
        </>
      ) : (
        <>
          <circle r={12} fill={isSelected ? "#3b82f6" : pin.color} />
          <circle r={3} fill="white" />
        </>
      )}
    </g>
  );
}
