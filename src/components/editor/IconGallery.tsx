"use client";

import { useEffect, useMemo, useState } from "react";
import { SearchIcon } from "lucide-react";
import {
  GalleryIcon,
  ICON_STYLES,
  IconIndex,
  IconStyle,
  iconLabel,
  loadIconStyle,
} from "@/lib/materialIcons";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group";
import { cn } from "@/lib/utils";

const PAGE = 120;

interface IconGalleryProps {
  color: string;
  selected: { style: IconStyle; name: string } | null;
  onPick: (icon: GalleryIcon) => void;
  /** Override the icon loader (Storybook) */
  load?: (style: IconStyle) => Promise<IconIndex>;
}

export function IconGallery({ color, selected, onPick, load = loadIconStyle }: IconGalleryProps) {
  const [style, setStyle] = useState<IconStyle>(selected?.style ?? "filled");
  const [index, setIndex] = useState<IconIndex | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [limit, setLimit] = useState(PAGE);

  useEffect(() => {
    let cancelled = false;
    load(style)
      .then((idx) => !cancelled && (setIndex(idx), setError(null)))
      .catch((e) => !cancelled && setError(e.message));
    return () => {
      cancelled = true;
    };
  }, [style, load]);

  const matches = useMemo(() => {
    if (!index) return [];
    const terms = query.toLowerCase().trim().split(/[\s_]+/).filter(Boolean);
    const names = Object.keys(index);
    return terms.length ? names.filter((n) => terms.every((t) => n.includes(t))) : names;
  }, [index, query]);

  const shown = matches.slice(0, limit);

  return (
    <div className="flex flex-col gap-2 rounded-lg border bg-muted/30 p-2">
      <InputGroup>
        <InputGroupAddon>
          <SearchIcon />
        </InputGroupAddon>
        <InputGroupInput
          autoFocus
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setLimit(PAGE);
          }}
          placeholder="Search icons… e.g. food, park"
          aria-label="Search icons"
        />
        {index && (
          <InputGroupAddon align="inline-end" className="text-xs tabular-nums">
            {matches.length}
          </InputGroupAddon>
        )}
      </InputGroup>

      <Tabs
        value={style}
        onValueChange={(s) => {
          setStyle(s as IconStyle);
          setLimit(PAGE);
        }}
      >
        <TabsList className="w-full">
          {ICON_STYLES.map((s) => (
            <TabsTrigger key={s} value={s} className="text-xs capitalize">
              {s}
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>

      <div className="-mr-1 h-56 overflow-y-auto pr-1">
        {error ? (
          <p className="p-2 text-sm text-destructive">{error}</p>
        ) : !index ? (
          <div className="grid grid-cols-6 gap-1" aria-label="Loading icons">
            {Array.from({ length: 24 }, (_, i) => (
              <Skeleton key={i} className="aspect-square" />
            ))}
          </div>
        ) : shown.length === 0 ? (
          <p className="p-2 text-center text-sm text-muted-foreground">No icons match “{query}”</p>
        ) : (
          <div className="grid grid-cols-6 gap-1">
            {shown.map((name) => {
              const isSel = selected?.style === style && selected.name === name;
              return (
                <Tooltip key={name}>
                  <TooltipTrigger asChild>
                    <button
                      type="button"
                      aria-label={iconLabel(name)}
                      aria-pressed={isSel}
                      onClick={() => onPick({ style, name, body: index[name] })}
                      className={cn(
                        "flex aspect-square items-center justify-center rounded-md outline-none transition-colors hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring/50",
                        isSel && "bg-primary/15 ring-2 ring-primary",
                      )}
                    >
                      <svg
                        viewBox="0 0 24 24"
                        className="size-6"
                        fill="currentColor"
                        style={{ color }}
                        aria-hidden
                        dangerouslySetInnerHTML={{ __html: index[name] }}
                      />
                    </button>
                  </TooltipTrigger>
                  <TooltipContent>{iconLabel(name)}</TooltipContent>
                </Tooltip>
              );
            })}
          </div>
        )}
        {matches.length > shown.length && (
          <Button
            variant="ghost"
            size="sm"
            className="mt-2 w-full"
            onClick={() => setLimit((l) => l + PAGE * 2)}
          >
            Show more ({matches.length - shown.length})
          </Button>
        )}
      </div>
    </div>
  );
}
