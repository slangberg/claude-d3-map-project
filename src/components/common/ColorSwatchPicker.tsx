"use client";

import { BanIcon, CheckIcon, PlusIcon } from "lucide-react";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";

interface ColorSwatchPickerProps {
  /** Current colour (hex). `null` means "none" when `allowNone` is set. */
  value: string | null;
  onChange: (color: string | null) => void;
  presets: string[];
  /** Show a "none" swatch that sets the value to null */
  allowNone?: boolean;
  disabled?: boolean;
  /** Accessible name for the group, e.g. "Pin colour" */
  label: string;
}

const swatch =
  "relative flex size-7 shrink-0 items-center justify-center rounded-full ring-1 ring-foreground/15 outline-none transition-transform hover:scale-110 focus-visible:ring-3 focus-visible:ring-ring/60 data-[selected=true]:ring-2 data-[selected=true]:ring-offset-2 data-[selected=true]:ring-primary data-[selected=true]:ring-offset-background";

/** Lightness check so the check mark stays visible on light swatches. */
const isLight = (hex: string) => {
  const n = parseInt(hex.slice(1, 7), 16);
  if (Number.isNaN(n)) return false;
  const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  return 0.299 * r + 0.587 * g + 0.114 * b > 160;
};

/** Row of preset colour swatches plus a custom colour picker. */
export function ColorSwatchPicker({ value, onChange, presets, allowNone, disabled, label }: ColorSwatchPickerProps) {
  const custom = value !== null && !presets.includes(value);

  return (
    <div
      role="radiogroup"
      aria-label={label}
      aria-disabled={disabled}
      className={cn("flex flex-wrap items-center gap-2", disabled && "pointer-events-none opacity-40")}
    >
      {allowNone && (
        <Tooltip>
          <TooltipTrigger asChild>
            <button
              type="button"
              role="radio"
              aria-checked={value === null}
              aria-label="None"
              data-selected={value === null}
              onClick={() => onChange(null)}
              className={cn(swatch, "bg-muted text-muted-foreground")}
            >
              <BanIcon className="size-4" />
            </button>
          </TooltipTrigger>
          <TooltipContent>None</TooltipContent>
        </Tooltip>
      )}
      {presets.map((c) => (
        <button
          key={c}
          type="button"
          role="radio"
          aria-checked={value === c}
          aria-label={c}
          data-selected={value === c}
          onClick={() => onChange(c)}
          className={swatch}
          style={{ backgroundColor: c }}
        >
          {value === c && <CheckIcon className={cn("size-3.5", isLight(c) ? "text-black" : "text-white")} />}
        </button>
      ))}
      <Tooltip>
        <TooltipTrigger asChild>
          <label
            data-selected={custom}
            className={cn(
              swatch,
              "cursor-pointer has-focus-visible:ring-3 has-focus-visible:ring-ring/60",
              !custom && "border border-dashed border-muted-foreground/50 bg-transparent ring-0",
            )}
            style={custom ? { backgroundColor: value! } : undefined}
          >
            {custom ? (
              <CheckIcon className={cn("size-3.5", isLight(value!) ? "text-black" : "text-white")} />
            ) : (
              <PlusIcon className="size-3.5 text-muted-foreground" />
            )}
            <input
              type="color"
              value={value ?? "#ffffff"}
              onChange={(e) => onChange(e.target.value)}
              className="absolute inset-0 size-full cursor-pointer opacity-0"
              aria-label={`Custom ${label.toLowerCase()}`}
            />
          </label>
        </TooltipTrigger>
        <TooltipContent>{custom ? value : "Custom colour"}</TooltipContent>
      </Tooltip>
    </div>
  );
}
