"use client";

import { useState, useCallback, useEffect } from "react";
import Link from "next/link";
import { MapData, PinData } from "@/types";
import { EditorCanvas } from "./EditorCanvas";
import { PinSidebar } from "./PinSidebar";
import { Button } from "@/components/ui/Button";
import { EmbedCodeBox } from "@/components/ui/EmbedCodeBox";
import { DeleteMapButton } from "@/components/ui/DeleteMapButton";

interface MapEditorProps {
  initialMap: MapData;
}

export function MapEditor({ initialMap }: MapEditorProps) {
  const [map, setMap] = useState<MapData>(initialMap);
  const [selectedPinId, setSelectedPinId] = useState<string | null>(null);
  const [showEmbed, setShowEmbed] = useState(false);
  const [saving, setSaving] = useState(false);
  const [movingPinId, setMovingPinId] = useState<string | null>(null);

  // Any selection change ends position editing
  const selectPin = useCallback((id: string | null) => {
    setSelectedPinId(id);
    setMovingPinId(null);
  }, []);

  useEffect(() => {
    if (!movingPinId) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMovingPinId(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [movingPinId]);

  const selectedPin = map.pins.find((p) => p.id === selectedPinId) ?? null;
  const allCategories = [...new Set(map.pins.map((p) => p.category).filter(Boolean))];

  const handleCanvasClick = async (xPercent: number, yPercent: number) => {
    if (movingPinId) return; // no new pins while repositioning
    const res = await fetch("/api/pins", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        mapId: map.id,
        xPercent,
        yPercent,
        title: "New Pin",
        content: "",
      }),
    });
    if (!res.ok) return;
    const pin: PinData = await res.json();
    setMap((prev) => ({ ...prev, pins: [...prev.pins, pin] }));
    setSelectedPinId(pin.id);
  };

  const handlePinUpdate = useCallback(async (id: string, data: Partial<PinData>) => {
    const res = await fetch("/api/pins", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, ...data }),
    });
    if (!res.ok) {
      const { error } = await res.json().catch(() => ({}));
      throw new Error(error ?? "Couldn't save the pin");
    }
    const updated: PinData = await res.json();
    setMap((prev) => ({
      ...prev,
      pins: prev.pins.map((p) => (p.id === id ? { ...p, ...updated } : p)),
    }));
  }, []);

  const handlePinDragEnd = useCallback(
    async (id: string, xPercent: number, yPercent: number) => {
      setMap((prev) => ({
        ...prev,
        pins: prev.pins.map((p) =>
          p.id === id ? { ...p, xPercent, yPercent } : p
        ),
      }));
      await fetch("/api/pins", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, xPercent, yPercent }),
      });
    },
    []
  );

  const handlePinDelete = async (id: string) => {
    await fetch(`/api/pins?id=${id}`, { method: "DELETE" });
    setMap((prev) => ({ ...prev, pins: prev.pins.filter((p) => p.id !== id) }));
    selectPin(null);
  };

  const handleTitleSave = async () => {
    setSaving(true);
    await fetch(`/api/maps/${map.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title: map.title }),
    });
    setSaving(false);
  };

  return (
    <div className="flex flex-col h-screen overflow-hidden bg-zinc-950">
      {/* Toolbar */}
      <header className="flex items-center gap-3 px-4 py-3 border-b-2 border-zinc-800 bg-zinc-900 shrink-0">
        <Link href="/" className="text-zinc-500 hover:text-zinc-300 text-[10px] uppercase tracking-widest transition-colors">
          ← Maps
        </Link>
        <span className="text-zinc-700">·</span>
        <input
          value={map.title}
          onChange={(e) => setMap((prev) => ({ ...prev, title: e.target.value }))}
          onBlur={handleTitleSave}
          className="flex-1 min-w-0 font-bold text-zinc-100 bg-transparent border-b-2 border-transparent hover:border-zinc-700 focus:border-blue-500 focus:outline-none px-1 py-0.5 text-sm transition-colors"
          placeholder="Map title"
        />
        {saving && <span className="text-[10px] uppercase tracking-widest text-zinc-600">Saving…</span>}
        <Link href={`/maps/${map.id}`} target="_blank">
          <Button variant="secondary" size="sm">Preview</Button>
        </Link>
        <Button variant="secondary" size="sm" onClick={() => setShowEmbed((v) => !v)}>
          {showEmbed ? "Hide Embed" : "Embed"}
        </Button>
        <span className="text-zinc-700">·</span>
        <DeleteMapButton mapId={map.id} mapTitle={map.title} redirectTo="/" compact />
      </header>

      {showEmbed && (
        <div className="px-4 py-3 border-b-2 border-zinc-800 bg-zinc-900/50">
          <EmbedCodeBox mapId={map.id} />
        </div>
      )}

      <div className="flex flex-1 overflow-hidden">
        <EditorCanvas
          backgroundUrl={map.backgroundUrl}
          backgroundWidth={map.backgroundWidth}
          backgroundHeight={map.backgroundHeight}
          pins={map.pins}
          selectedPinId={selectedPinId}
          movingPinId={movingPinId}
          onCanvasClick={handleCanvasClick}
          onPinSelect={selectPin}
          onPinDragEnd={handlePinDragEnd}
        />
        <PinSidebar
          pin={selectedPin}
          allCategories={allCategories}
          onUpdate={handlePinUpdate}
          onDelete={handlePinDelete}
          onClose={() => selectPin(null)}
          isMoving={!!selectedPin && movingPinId === selectedPin.id}
          onToggleMoving={() =>
            setMovingPinId((cur) => (cur ? null : selectedPinId))
          }
        />
      </div>
    </div>
  );
}
