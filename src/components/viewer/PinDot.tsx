"use client";

import { PinData } from "@/types";
import { PinGraphic, PIN_SCALE } from "@/components/common/PinGraphic";

interface PinDotProps {
  pin: PinData;
  mapWidth: number;
  mapHeight: number;
  isActive: boolean;
  onClick: (pin: PinData, svgX: number, svgY: number) => void;
}

export function PinDot({ pin, mapWidth, mapHeight, isActive, onClick }: PinDotProps) {
  const svgX = (pin.xPercent / 100) * mapWidth;
  const svgY = (pin.yPercent / 100) * mapHeight;

  return (
    <g
      transform={`translate(${svgX}, ${svgY})`}
      style={{ cursor: "pointer" }}
      onClick={() => onClick(pin, svgX, svgY)}
      role="button"
      aria-label={pin.title}
    >
      <g style={PIN_SCALE}>
      {isActive && (
        <circle r={20} fill="rgba(59,130,246,0.2)" stroke="#3b82f6" strokeWidth={1.5} />
      )}
      <PinGraphic pin={pin} />
      </g>
    </g>
  );
}
