"use client";

import { useEffect, useMemo, useState } from "react";
import {
  GalleryIcon,
  ICON_STYLES,
  IconIndex,
  IconStyle,
  iconLabel,
  loadIconStyle,
} from "@/lib/materialIcons";

const PAGE = 120;

interface IconGalleryProps {
  color: string;
  selected: { style: IconStyle; name: string } | null;
  onPick: (icon: GalleryIcon) => void;
}

export function IconGallery({ color, selected, onPick }: IconGalleryProps) {
  const [style, setStyle] = useState<IconStyle>(selected?.style ?? "filled");
  const [index, setIndex] = useState<IconIndex | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [limit, setLimit] = useState(PAGE);

  useEffect(() => {
    let cancelled = false;
    loadIconStyle(style)
      .then((idx) => !cancelled && (setIndex(idx), setError(null)))
      .catch((e) => !cancelled && setError(e.message));
    return () => {
      cancelled = true;
    };
  }, [style]);

  const matches = useMemo(() => {
    if (!index) return [];
    const terms = query.toLowerCase().trim().split(/[\s_]+/).filter(Boolean);
    const names = Object.keys(index);
    return terms.length ? names.filter((n) => terms.every((t) => n.includes(t))) : names;
  }, [index, query]);

  const shown = matches.slice(0, limit);

  return (
    <div className="flex flex-col gap-2 border-2 border-zinc-700 bg-zinc-950/60 p-2">
      <input
        autoFocus
        value={query}
        onChange={(e) => {
          setQuery(e.target.value);
          setLimit(PAGE);
        }}
        placeholder="Search icons… e.g. food, park"
        className="w-full border-2 border-zinc-700 bg-zinc-800 px-2.5 py-1.5 text-xs text-zinc-100 placeholder:text-zinc-400 focus:border-blue-500 focus:outline-none transition-colors"
      />

      <div className="grid grid-cols-4 gap-1" role="tablist" aria-label="Icon style">
        {ICON_STYLES.map((s) => (
          <button
            key={s}
            type="button"
            role="tab"
            aria-selected={style === s}
            onClick={() => {
              setStyle(s);
              setLimit(PAGE);
            }}
            className={`py-1 text-[9px] font-bold uppercase tracking-widest border-2 transition-colors ${
              style === s
                ? "bg-zinc-700 border-zinc-500 text-zinc-100"
                : "border-transparent text-zinc-300 hover:text-zinc-300"
            }`}
          >
            {s}
          </button>
        ))}
      </div>

      <div className="h-56 overflow-y-auto -mr-1 pr-1">
        {error ? (
          <p className="text-xs text-red-400 p-2">{error}</p>
        ) : !index ? (
          <p className="text-[10px] uppercase tracking-widest text-zinc-400 p-2">Loading…</p>
        ) : shown.length === 0 ? (
          <p className="text-[10px] uppercase tracking-widest text-zinc-400 p-2">No icons match</p>
        ) : (
          <div className="grid grid-cols-6 gap-1">
            {shown.map((name) => {
              const isSel = selected?.style === style && selected.name === name;
              return (
                <button
                  key={name}
                  type="button"
                  title={iconLabel(name)}
                  aria-label={iconLabel(name)}
                  aria-pressed={isSel}
                  onClick={() => onPick({ style, name, body: index[name] })}
                  className={`aspect-square flex items-center justify-center border-2 transition-colors ${
                    isSel
                      ? "border-blue-500 bg-blue-500/15"
                      : "border-transparent hover:border-zinc-600 hover:bg-zinc-800"
                  }`}
                >
                  <svg
                    viewBox="0 0 24 24"
                    className="w-6 h-6"
                    fill="currentColor"
                    style={{ color }}
                    aria-hidden
                    dangerouslySetInnerHTML={{ __html: index[name] }}
                  />
                </button>
              );
            })}
          </div>
        )}
        {matches.length > shown.length && (
          <button
            type="button"
            onClick={() => setLimit((l) => l + PAGE * 2)}
            className="w-full mt-2 py-1.5 text-[10px] font-bold uppercase tracking-widest text-zinc-200 hover:text-zinc-100 border-2 border-zinc-800 hover:border-zinc-600 transition-colors"
          >
            Show more ({matches.length - shown.length})
          </button>
        )}
      </div>
    </div>
  );
}
