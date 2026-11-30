"use client";

import { LocateFixedIcon, MinusIcon, PlusIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ButtonGroup } from "@/components/ui/button-group";
import { Kbd } from "@/components/ui/kbd";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";

interface ZoomControlsProps {
  onZoomIn: () => void;
  onZoomOut: () => void;
  onReset: () => void;
  className?: string;
}

const controls = [
  { key: "in", label: "Zoom in", kbd: "+", Icon: PlusIcon },
  { key: "reset", label: "Reset view", kbd: "0", Icon: LocateFixedIcon },
  { key: "out", label: "Zoom out", kbd: "−", Icon: MinusIcon },
] as const;

/** Floating zoom buttons for the map canvas (editor and viewer). */
export function ZoomControls({ onZoomIn, onZoomOut, onReset, className }: ZoomControlsProps) {
  const actions = { in: onZoomIn, reset: onReset, out: onZoomOut };

  return (
    <ButtonGroup
      orientation="vertical"
      aria-label="Zoom"
      className={cn("absolute right-3 bottom-3 rounded-lg shadow-lg shadow-black/30", className)}
      // Keep clicks from reaching the map (which would place a pin in the editor)
      onClick={(e) => e.stopPropagation()}
      onPointerDown={(e) => e.stopPropagation()}
    >
      {controls.map(({ key, label, kbd, Icon }) => (
        <Tooltip key={key}>
          <TooltipTrigger asChild>
            <Button
              variant="outline"
              size="icon"
              className="bg-popover/95 backdrop-blur dark:bg-popover/95"
              onClick={actions[key]}
              aria-label={label}
            >
              <Icon />
            </Button>
          </TooltipTrigger>
          <TooltipContent side="left">
            {label} <Kbd>{kbd}</Kbd>
          </TooltipContent>
        </Tooltip>
      ))}
    </ButtonGroup>
  );
}
