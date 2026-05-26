"use client";

import { useState } from "react";
import { PinData } from "@/types";

interface PinListPanelProps {
  pins: PinData[];
  selectedPinId: string | null;
  onPinSelect: (id: string) => void;
}

export function PinListPanel({ pins, selectedPinId, onPinSelect }: PinListPanelProps) {
  const [open, setOpen] = useState(true);

  // Group pins by category; uncategorized go under ""
  const groups = pins.reduce<Record<string, PinData[]>>((acc, pin) => {
    const key = pin.category || "";
    (acc[key] ??= []).push(pin);
    return acc;
  }, {});

  // Sort: named categories alphabetically first, then uncategorized
  const sortedKeys = Object.keys(groups).sort((a, b) => {
    if (!a) return 1;
    if (!b) return -1;
    return a.localeCompare(b);
  });

  return (
    <div className="absolute top-3 left-3 z-10 w-56 select-none">
      {/* Toggle button */}
      <button
        onClick={() => setOpen((v) => !v)}
        className="flex items-center gap-2 px-3 py-2 bg-zinc-900/95 border-2 border-zinc-700 text-[10px] font-bold uppercase tracking-widest text-zinc-400 hover:text-zinc-100 hover:border-zinc-500 transition-colors shadow-lg shadow-black/40 w-full"
      >
        <span className="flex-1 text-left">
          Pins
          <span className="ml-1.5 text-zinc-500">{pins.length}</span>
        </span>
        <span className="text-zinc-500 text-[10px]">{open ? "▲" : "▼"}</span>
      </button>

      {open && pins.length > 0 && (
        <div className="mt-1 bg-zinc-900/95 border-2 border-zinc-700 shadow-lg shadow-black/40 overflow-hidden">
          <div className="max-h-80 overflow-y-auto">
            {sortedKeys.map((key) => (
              <div key={key}>
                {/* Category header */}
                <div className="px-3 py-1.5 bg-zinc-800/80 border-b-2 border-zinc-800">
                  {key ? (
                    <span className="text-[9px] font-black uppercase tracking-widest text-zinc-400">
                      {key}
                    </span>
                  ) : (
                    <span className="text-[9px] font-black uppercase tracking-widest text-zinc-600">
                      Uncategorized
                    </span>
                  )}
                </div>
                {/* Pins in this category */}
                {groups[key].map((pin) => (
                  <button
                    key={pin.id}
                    onClick={() => onPinSelect(pin.id)}
                    className={`w-full flex items-center gap-2.5 px-3 py-2 text-left transition-colors border-b border-zinc-800/50 last:border-0 ${
                      selectedPinId === pin.id
                        ? "bg-blue-600/20 text-zinc-100"
                        : "text-zinc-400 hover:bg-zinc-800/70 hover:text-zinc-100"
                    }`}
                  >
                    <span
                      className="w-2 h-2 shrink-0"
                      style={{ backgroundColor: pin.color }}
                    />
                    <span className="text-[11px] truncate">{pin.title || "Untitled pin"}</span>
                  </button>
                ))}
              </div>
            ))}
          </div>
        </div>
      )}

      {open && pins.length === 0 && (
        <div className="mt-1 bg-zinc-900/95 border-2 border-zinc-700 px-3 py-4 text-center">
          <p className="text-[10px] uppercase tracking-widest text-zinc-600">No pins yet</p>
          <p className="text-[10px] text-zinc-700 mt-0.5 uppercase tracking-wide">Click the map to place one</p>
        </div>
      )}
    </div>
  );
}
