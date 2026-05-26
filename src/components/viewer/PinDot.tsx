"use client";

import { PinData } from "@/types";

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
      {isActive && (
        <circle r={20} fill="rgba(59,130,246,0.2)" stroke="#3b82f6" strokeWidth={1.5} />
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
          <circle
            r={12}
            fill={isActive ? "#3b82f6" : pin.color}
            stroke="white"
            strokeWidth={2}
          />
          <circle r={3} fill="white" />
        </>
      )}
    </g>
  );
}
