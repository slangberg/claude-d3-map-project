"use client";

import { useState, useSyncExternalStore } from "react";
import { CheckIcon, CopyIcon, ExternalLinkIcon } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { InputGroup, InputGroupAddon, InputGroupButton, InputGroupInput } from "@/components/ui/input-group";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

interface EmbedCodeBoxProps {
  mapId: string;
  /** Map image size; the iframe keeps this aspect ratio at any width */
  width?: number;
  height?: number;
}

// The origin never changes, so there is nothing to subscribe to.
const subscribe = () => () => {};

function useCopy() {
  const [copied, setCopied] = useState(false);
  const copy = (text: string, what: string) =>
    navigator.clipboard.writeText(text).then(
      () => {
        setCopied(true);
        toast.success(`${what} copied`);
        setTimeout(() => setCopied(false), 2000);
      },
      () => toast.error("Couldn't copy to the clipboard"),
    );
  return { copied, copy };
}

/** Share link and a responsive iframe embed code for a map, with copy buttons. */
export function EmbedCodeBox({ mapId, width = 4, height = 3 }: EmbedCodeBoxProps) {
  const code = useCopy();
  const link = useCopy();

  // "" on the server and during hydration (so the HTML matches), then the
  // real origin. Reading window during render caused a hydration mismatch.
  const origin = useSyncExternalStore(
    subscribe,
    () => window.location.origin,
    () => "",
  );
  const embedUrl = `${origin}/embed/${mapId}`;

  // Fills the width of its container and keeps the map's proportions, so no
  // fixed width or height is needed.
  const snippet = `<iframe\n  src="${embedUrl}"\n  title="Interactive map"\n  style="width:100%; aspect-ratio:${width}/${height}; border:0;"\n  loading="lazy"\n  allowfullscreen\n></iframe>`;

  return (
    <Tabs defaultValue="embed" className="gap-3">
      <TabsList className="w-full">
        <TabsTrigger value="embed">Embed</TabsTrigger>
        <TabsTrigger value="link">Link</TabsTrigger>
      </TabsList>

      <TabsContent value="embed" className="flex flex-col gap-3">
        <div className="relative">
          <pre className="max-h-48 overflow-auto rounded-lg border bg-muted/50 p-3 pr-12 font-mono text-xs leading-relaxed whitespace-pre-wrap break-all text-success">
            {snippet}
          </pre>
          <Button
            variant="outline"
            size="icon-sm"
            className="absolute top-2 right-2"
            onClick={() => code.copy(snippet, "Embed code")}
            aria-label="Copy embed code"
          >
            {code.copied ? <CheckIcon /> : <CopyIcon />}
          </Button>
        </div>
      </TabsContent>

      <TabsContent value="link" className="flex flex-col gap-2">
        <InputGroup>
          <InputGroupInput readOnly value={embedUrl} aria-label="Share link" onFocus={(e) => e.target.select()} />
          <InputGroupAddon align="inline-end">
            <InputGroupButton size="icon-xs" onClick={() => link.copy(embedUrl, "Link")} aria-label="Copy link">
              {link.copied ? <CheckIcon /> : <CopyIcon />}
            </InputGroupButton>
          </InputGroupAddon>
        </InputGroup>
        <Button variant="outline" size="sm" asChild>
          <a href={`/embed/${mapId}`} target="_blank" rel="noopener noreferrer">
            <ExternalLinkIcon /> Open full-screen map
          </a>
        </Button>
        <p className="text-xs text-muted-foreground">Anyone with the link can view this map.</p>
      </TabsContent>
    </Tabs>
  );
}
