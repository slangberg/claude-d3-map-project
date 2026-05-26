"use client";

import { PinData } from "@/types";

interface TooltipProps {
  pin: PinData;
  x: number;
  y: number;
  onClose: () => void;
}

export function Tooltip({ pin, x, y, onClose }: TooltipProps) {
  return (
    <div
      className="absolute z-50 max-w-xs shadow-2xl shadow-black/60 bg-zinc-900 border-2 border-zinc-700 p-3 pointer-events-auto"
      style={{
        left: x,
        top: y,
        transform: "translate(-50%, calc(-100% - 18px))",
      }}
    >
      {/* Arrow */}
      <div
        className="absolute left-1/2 -translate-x-1/2 w-3 h-3 bg-zinc-900 border-b-2 border-r-2 border-zinc-700 rotate-45"
        style={{ bottom: -7 }}
      />
      <div className="relative">
        <button
          onClick={onClose}
          className="absolute -top-1 -right-1 w-5 h-5 flex items-center justify-center bg-zinc-800 border-2 border-zinc-700 text-zinc-400 hover:bg-zinc-700 hover:text-zinc-200 text-xs leading-none transition-colors"
          aria-label="Close tooltip"
        >
          &times;
        </button>
        {pin.category && (
          <p
            className="text-[9px] font-black uppercase tracking-widest mb-1"
            style={{ color: pin.color }}
          >
            {pin.category}
          </p>
        )}
        <p className="font-bold text-sm text-zinc-100 pr-4">{pin.title}</p>
        {pin.content && (
          <p className="text-xs text-zinc-400 mt-1 whitespace-pre-wrap leading-relaxed">{pin.content}</p>
        )}
      </div>
    </div>
  );
}
