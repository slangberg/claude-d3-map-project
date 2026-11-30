"use client";

import { useMemo, useState } from "react";
import { ChevronDownIcon, MapPinIcon, SearchIcon } from "lucide-react";
import { PinData } from "@/types";
import { Badge } from "@/components/ui/badge";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group";
import { cn } from "@/lib/utils";

interface PinListPanelProps {
  pins: PinData[];
  selectedPinId: string | null;
  onPinSelect: (id: string) => void;
  /** Start collapsed (e.g. small embeds) */
  defaultOpen?: boolean;
  className?: string;
}

/** Floating, collapsible list of pins grouped by category, with a search box. */
export function PinListPanel({ pins, selectedPinId, onPinSelect, defaultOpen = true, className }: PinListPanelProps) {
  const [open, setOpen] = useState(defaultOpen);
  const [query, setQuery] = useState("");

  const { keys, groups } = useMemo(() => {
    const q = query.trim().toLowerCase();
    const shown = q
      ? pins.filter((p) => p.title.toLowerCase().includes(q) || p.category?.toLowerCase().includes(q))
      : pins;
    // Group by category; uncategorized go under ""
    const groups = shown.reduce<Record<string, PinData[]>>((acc, pin) => {
      (acc[pin.category || ""] ??= []).push(pin);
      return acc;
    }, {});
    // Named categories alphabetically first, then uncategorized
    const keys = Object.keys(groups).sort((a, b) => (!a ? 1 : !b ? -1 : a.localeCompare(b)));
    return { keys, groups };
  }, [pins, query]);

  return (
    <Collapsible
      open={open}
      onOpenChange={setOpen}
      className={cn(
        "absolute top-3 left-3 z-10 w-60 overflow-hidden rounded-xl border bg-popover/95 text-popover-foreground shadow-lg shadow-black/30 backdrop-blur select-none",
        className,
      )}
      // Keep clicks from reaching the map (which would place a pin in the editor)
      onClick={(e) => e.stopPropagation()}
      onPointerDown={(e) => e.stopPropagation()}
    >
      <CollapsibleTrigger className="flex w-full items-center gap-2 px-3 py-2.5 text-sm font-medium outline-none hover:bg-accent/50 focus-visible:ring-3 focus-visible:ring-ring/50">
        <MapPinIcon className="size-4 text-muted-foreground" />
        <span className="flex-1 text-left">Pins</span>
        <Badge variant="secondary" className="tabular-nums">
          {pins.length}
        </Badge>
        <ChevronDownIcon className={cn("size-4 text-muted-foreground transition-transform", open && "rotate-180")} />
      </CollapsibleTrigger>

      <CollapsibleContent className="border-t">
        {pins.length === 0 ? (
          <div className="px-3 py-5 text-center">
            <p className="text-sm text-muted-foreground">No pins yet</p>
            <p className="mt-0.5 text-xs text-muted-foreground/70">Click the map to place one</p>
          </div>
        ) : (
          <>
            {pins.length > 5 && (
              <div className="p-2 pb-0">
                <InputGroup className="h-7">
                  <InputGroupAddon>
                    <SearchIcon />
                  </InputGroupAddon>
                  <InputGroupInput
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Search pins…"
                    aria-label="Search pins"
                    className="text-xs"
                  />
                </InputGroup>
              </div>
            )}
            <div className="max-h-80 overflow-y-auto p-1.5">
              {keys.length === 0 && <p className="px-2 py-3 text-center text-xs text-muted-foreground">No matches</p>}
              {keys.map((key) => (
                <div key={key} className="mb-1 last:mb-0">
                  <p className="px-2 pt-1.5 pb-1 text-[11px] font-medium tracking-wide text-muted-foreground uppercase">
                    {key || "Uncategorized"}
                  </p>
                  {groups[key].map((pin) => (
                    <button
                      key={pin.id}
                      type="button"
                      onClick={() => onPinSelect(pin.id)}
                      aria-current={selectedPinId === pin.id || undefined}
                      className={cn(
                        "flex w-full items-center gap-2.5 rounded-md px-2 py-1.5 text-left text-sm outline-none transition-colors hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring/50",
                        selectedPinId === pin.id && "bg-primary/15 text-foreground hover:bg-primary/20",
                      )}
                    >
                      <span
                        className="size-2.5 shrink-0 rounded-full ring-1 ring-foreground/20"
                        style={{ backgroundColor: pin.color }}
                      />
                      <span className="truncate">{pin.title || "Untitled pin"}</span>
                    </button>
                  ))}
                </div>
              ))}
            </div>
          </>
        )}
      </CollapsibleContent>
    </Collapsible>
  );
}
