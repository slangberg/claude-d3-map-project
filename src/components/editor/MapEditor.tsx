"use client";

import { useState, useCallback, useEffect, useRef } from "react";
import Link from "next/link";
import { MapData, PinData } from "@/types";
import { EditorCanvas } from "./EditorCanvas";
import { PinSidebar } from "./PinSidebar";
import { PinSizePopover } from "./PinSizePopover";
import { EllipsisVerticalIcon, EyeIcon, LayoutGridIcon, Share2Icon, Trash2Icon } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { AppHeader } from "@/components/common/AppHeader";
import { EmbedCodeBox } from "@/components/common/EmbedCodeBox";
import { DeleteMapDialog } from "@/components/common/DeleteMapDialog";

interface MapEditorProps {
  initialMap: MapData;
}

export function MapEditor({ initialMap }: MapEditorProps) {
  const [map, setMap] = useState<MapData>(initialMap);
  const [selectedPinId, setSelectedPinId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [movingPinId, setMovingPinId] = useState<string | null>(null);
  const savedTitle = useRef(initialMap.title);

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
    if (!res.ok) {
      toast.error("Couldn't add the pin");
      return;
    }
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
      const res = await fetch("/api/pins", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, xPercent, yPercent }),
      });
      if (!res.ok) toast.error("Couldn't save the new position");
    },
    []
  );

  const handlePinDelete = async (id: string) => {
    const res = await fetch(`/api/pins?id=${id}`, { method: "DELETE" });
    if (!res.ok) {
      // keep the pin on screen if the server didn't delete it
      toast.error("Couldn't delete the pin");
      return;
    }
    toast.success("Pin deleted");
    setMap((prev) => ({ ...prev, pins: prev.pins.filter((p) => p.id !== id) }));
    selectPin(null);
  };

  const savePinSize = async (patch: { pinSize?: number; pinMaxSize?: number }) => {
    setMap((prev) => ({ ...prev, ...patch }));
    const res = await fetch(`/api/maps/${map.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(patch),
    });
    if (!res.ok) toast.error("Couldn't save the pin size");
  };

  const handleTitleSave = async () => {
    if (map.title === savedTitle.current) return;
    setSaving(true);
    const res = await fetch(`/api/maps/${map.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title: map.title }),
    });
    setSaving(false);
    if (res.ok) {
      savedTitle.current = map.title;
      toast.success("Title saved");
    } else toast.error("Couldn't save the title");
  };

  return (
    <div className="flex h-screen flex-col overflow-hidden bg-background">
      <AppHeader
        title={
          <>
            <Input
              value={map.title}
              onChange={(e) => setMap((prev) => ({ ...prev, title: e.target.value }))}
              onBlur={handleTitleSave}
              onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()}
              aria-label="Map title"
              placeholder="Map title"
              className="h-8 max-w-xs min-w-0 border-transparent bg-transparent font-medium shadow-none hover:border-input focus-visible:border-ring dark:bg-transparent"
            />
            {saving && <Spinner className="text-muted-foreground" />}
          </>
        }
      >
        <Button variant="outline" size="sm" asChild>
          <Link href={`/maps/${map.id}`} target="_blank">
            <EyeIcon /> <span className="hidden lg:inline">Preview</span>
          </Link>
        </Button>
        <PinSizePopover
          pinSize={map.pinSize}
          pinMaxSize={map.pinMaxSize}
          onChange={(patch) => setMap((prev) => ({ ...prev, ...patch }))}
          onCommit={savePinSize}
        />
        <Dialog>
          <DialogTrigger asChild>
            <Button size="sm">
              <Share2Icon /> <span className="hidden sm:inline">Share</span>
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-lg">
            <DialogHeader>
              <DialogTitle>Share “{map.title}”</DialogTitle>
              <DialogDescription>Embed the interactive map on any website, or share a direct link.</DialogDescription>
            </DialogHeader>
            <EmbedCodeBox mapId={map.id} width={map.backgroundWidth} height={map.backgroundHeight} />
          </DialogContent>
        </Dialog>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon-sm" aria-label="More map actions">
              <EllipsisVerticalIcon />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-44">
            <DropdownMenuItem asChild>
              <Link href="/">
                <LayoutGridIcon /> All maps
              </Link>
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem variant="destructive" onSelect={() => setConfirmDelete(true)}>
              <Trash2Icon /> Delete map
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
        <DeleteMapDialog
          mapId={map.id}
          mapTitle={map.title}
          redirectTo="/"
          open={confirmDelete}
          onOpenChange={setConfirmDelete}
        />
      </AppHeader>

      <div className="flex flex-1 flex-col overflow-hidden md:flex-row">
        <EditorCanvas
          backgroundUrl={map.backgroundUrl}
          backgroundWidth={map.backgroundWidth}
          backgroundHeight={map.backgroundHeight}
          pinSize={map.pinSize}
          pinMaxSize={map.pinMaxSize}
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
