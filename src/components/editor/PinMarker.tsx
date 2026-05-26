"use client";

import { usePinDrag } from "@/hooks/usePinDrag";
import { PinData } from "@/types";

interface PinMarkerProps {
  pin: PinData;
  svgRef: React.RefObject<SVGSVGElement | null>;
  mapWidth: number;
  mapHeight: number;
  isSelected: boolean;
  onSelect: (id: string) => void;
  onDragEnd: (id: string, xPercent: number, yPercent: number) => void;
}

export function PinMarker({
  pin,
  svgRef,
  mapWidth,
  mapHeight,
  isSelected,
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

  return (
    <g
      transform={`translate(${svgX}, ${svgY})`}
      style={{ cursor: "grab" }}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onClick={(e) => {
        e.stopPropagation();
        onSelect(pin.id);
      }}
    >
      {isSelected && (
        <circle
          r={22}
          fill="none"
          stroke="#3b82f6"
          strokeWidth={2}
          strokeDasharray="4 2"
          opacity={0.8}
        />
      )}
      {pin.iconUrl ? (
        <image
          href={pin.iconUrl}
          x={-16}
          y={-32}
          width={32}
          height={32}
          style={{ pointerEvents: "none" }}
        />
      ) : (
        <>
          <circle r={12} fill={isSelected ? "#3b82f6" : pin.color} stroke="white" strokeWidth={2} />
          <circle r={3} fill="white" />
        </>
      )}
    </g>
  );
}
