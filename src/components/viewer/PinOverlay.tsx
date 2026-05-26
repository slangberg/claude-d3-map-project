"use client";

import { PinData } from "@/types";
import { PinDot } from "./PinDot";

interface PinOverlayProps {
  pins: PinData[];
  mapWidth: number;
  mapHeight: number;
  activePinId: string | null;
  onPinClick: (pin: PinData, svgX: number, svgY: number) => void;
}

export function PinOverlay({
  pins,
  mapWidth,
  mapHeight,
  activePinId,
  onPinClick,
}: PinOverlayProps) {
  return (
    <g id="pin-overlay">
      {pins.map((pin) => (
        <PinDot
          key={pin.id}
          pin={pin}
          mapWidth={mapWidth}
          mapHeight={mapHeight}
          isActive={pin.id === activePinId}
          onClick={onPinClick}
        />
      ))}
    </g>
  );
}
