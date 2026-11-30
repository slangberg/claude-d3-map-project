"use client";

import { XIcon } from "lucide-react";
import { PinData } from "@/types";
import { Button } from "@/components/ui/button";

interface TooltipProps {
  pin: Pick<PinData, "title" | "content" | "category" | "color">;
  /** Container-relative position of the pin point */
  x: number;
  y: number;
  onClose: () => void;
}

/** Pin details card, anchored above the pin. Positioned by ViewerCanvas. */
export function Tooltip({ pin, x, y, onClose }: TooltipProps) {
  return (
    <div
      role="dialog"
      aria-label={pin.title}
      className="absolute z-50 w-max max-w-xs animate-in rounded-xl border bg-popover p-3 text-popover-foreground shadow-2xl shadow-black/50 duration-150 fade-in-0 zoom-in-95"
      style={{ left: x, top: y, transform: "translate(-50%, calc(-100% - 18px))" }}
      onPointerDown={(e) => e.stopPropagation()}
    >
      {/* Arrow */}
      <div className="absolute -bottom-[7px] left-1/2 size-3 -translate-x-1/2 rotate-45 border-r border-b bg-popover" />
      <Button
        variant="ghost"
        size="icon-xs"
        onClick={onClose}
        className="absolute top-1.5 right-1.5 text-muted-foreground"
        aria-label="Close"
      >
        <XIcon />
      </Button>
      <div className="relative pr-6">
        {pin.category && (
          <p className="mb-1 flex items-center gap-1.5 text-[11px] font-medium tracking-wide uppercase" style={{ color: pin.color }}>
            <span className="size-1.5 rounded-full" style={{ backgroundColor: pin.color }} />
            {pin.category}
          </p>
        )}
        <p className="text-sm font-semibold">{pin.title}</p>
        {pin.content && (
          <p className="mt-1 text-sm leading-relaxed whitespace-pre-wrap text-muted-foreground">{pin.content}</p>
        )}
      </div>
    </div>
  );
}
