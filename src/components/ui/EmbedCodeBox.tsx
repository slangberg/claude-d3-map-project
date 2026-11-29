"use client";

import { useState, useSyncExternalStore } from "react";
import { Button } from "./Button";

interface EmbedCodeBoxProps {
  mapId: string;
}

// The origin never changes, so there is nothing to subscribe to.
const subscribe = () => () => {};

export function EmbedCodeBox({ mapId }: EmbedCodeBoxProps) {
  const [copied, setCopied] = useState(false);

  // "" on the server and during hydration (so the HTML matches), then the
  // real origin. Reading window during render caused a hydration mismatch.
  const origin = useSyncExternalStore(
    subscribe,
    () => window.location.origin,
    () => "",
  );
  const embedUrl = `${origin}/embed/${mapId}`;

  const code = `<iframe\n  src="${embedUrl}"\n  width="800"\n  height="600"\n  frameborder="0"\n  allowfullscreen\n  style="border:none; max-width:100%;"\n></iframe>`;

  const copy = () => {
    navigator.clipboard.writeText(code).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between">
        <p className="text-[10px] font-bold uppercase tracking-widest text-zinc-500">Embed Code</p>
        <Button variant="secondary" size="sm" onClick={copy}>
          {copied ? "Copied!" : "Copy"}
        </Button>
      </div>
      <pre className="bg-zinc-950 border-2 border-zinc-800 p-3 text-xs text-emerald-400 overflow-x-auto whitespace-pre-wrap break-all font-mono">
        {code}
      </pre>
    </div>
  );
}
