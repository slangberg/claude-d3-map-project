"use client";

import { useState, useEffect } from "react";
import { PinData } from "@/types";
import { Input } from "@/components/ui/Input";
import { Textarea } from "@/components/ui/Textarea";
import { Button } from "@/components/ui/Button";
import { IconUploader } from "./IconUploader";
import { GalleryIcon, iconRef } from "@/lib/materialIcons";

const PRESET_COLORS = [
  "#ef4444",
  "#f97316",
  "#eab308",
  "#22c55e",
  "#3b82f6",
  "#8b5cf6",
  "#ec4899",
  "#64748b",
];

const OUTLINE_PRESETS = ["#ffffff", "#000000"];

interface PinSidebarProps {
  pin: PinData | null;
  allCategories: string[];
  onUpdate: (id: string, data: Partial<PinData>) => void | Promise<void>;
  onDelete: (id: string) => void;
  onClose: () => void;
  isMoving: boolean;
  onToggleMoving: () => void;
}

export function PinSidebar({
  pin,
  allCategories,
  onUpdate,
  onDelete,
  onClose,
  isMoving,
  onToggleMoving,
}: PinSidebarProps) {
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [category, setCategory] = useState("");
  const [color, setColor] = useState("#ef4444");
  const [outlineColor, setOutlineColor] = useState<string | null>(null);
  const [iconUrl, setIconUrl] = useState<string | null>(null);
  const [iconName, setIconName] = useState<string | null>(null);
  const [iconBody, setIconBody] = useState<string | null>(null);
  const [invisible, setInvisible] = useState(false);
  const [saving, setSaving] = useState(false);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  useEffect(() => {
    if (pin) {
      setTitle(pin.title);
      setContent(pin.content);
      setCategory(pin.category ?? "");
      setColor(pin.color);
      setOutlineColor(pin.outlineColor);
      setInvisible(pin.invisible);
      setIconUrl(pin.iconUrl);
      setIconName(pin.iconName);
      setIconBody(pin.iconBody);
      setSaveError(null);
      setConfirmingDelete(false);
    }
  }, [pin?.id]);

  // Uploaded images are drawn as-is, so an outline can't apply to them
  const outlineApplies = !(iconUrl && !iconName);

  const dirty =
    !!pin &&
    (title !== pin.title ||
      content !== pin.content ||
      category !== (pin.category ?? "") ||
      color !== pin.color ||
      outlineColor !== pin.outlineColor ||
      invisible !== pin.invisible ||
      iconUrl !== pin.iconUrl ||
      iconName !== pin.iconName);

  const handleSave = async () => {
    if (!pin) return;
    setSaving(true);
    setSaveError(null);
    try {
      // A pin has an uploaded icon or a gallery icon, never both
      await onUpdate(pin.id, { title, content, category, color, outlineColor, invisible, iconUrl, iconName });
    } catch (e) {
      setSaveError(e instanceof Error ? e.message : "Save failed");
    } finally {
      setSaving(false);
    }
  };

  if (!pin) {
    return (
      <aside className="w-72 border-l-2 border-zinc-800 bg-zinc-900 flex items-center justify-center p-6">
        <p className="text-xs text-zinc-600 text-center leading-relaxed uppercase tracking-wide">
          Click on the map to place a pin, or select an existing pin to edit it.
        </p>
      </aside>
    );
  }

  return (
    <aside className="w-72 border-l-2 border-zinc-800 bg-zinc-900 flex flex-col overflow-y-auto">
      <div className="flex items-center justify-between px-4 py-3 border-b-2 border-zinc-800">
        <div className="flex items-center gap-2">
          <h2 className="text-[10px] font-black uppercase tracking-widest text-zinc-300">Edit Pin</h2>
          {dirty && (
            <span className="text-[9px] font-bold uppercase tracking-widest text-amber-400 bg-amber-400/10 border-2 border-amber-400/30 px-1.5 py-0.5">
              unsaved
            </span>
          )}
        </div>
        <button
          onClick={onClose}
          className="text-zinc-500 hover:text-zinc-300 text-lg leading-none transition-colors"
          aria-label="Close"
        >
          &times;
        </button>
      </div>

      <div className="flex flex-col gap-4 p-4 flex-1">
        <Input
          label="Title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Pin title"
        />

        <Textarea
          label="Tooltip Content"
          value={content}
          onChange={(e) => setContent(e.target.value)}
          placeholder="Describe this location..."
        />

        {/* Category */}
        <div className="flex flex-col gap-1.5">
          <label className="text-[10px] font-bold uppercase tracking-widest text-zinc-500">Category</label>
          {allCategories.length > 0 && (
            <div className="flex flex-wrap gap-1 mb-1">
              {allCategories.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setCategory((prev) => (prev === c ? "" : c))}
                  className={`px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-widest border-2 transition-colors ${
                    category === c
                      ? "bg-blue-600 text-white border-blue-600"
                      : "bg-zinc-800 text-zinc-400 border-zinc-700 hover:border-zinc-500 hover:text-zinc-200"
                  }`}
                >
                  {c}
                </button>
              ))}
            </div>
          )}
          <input
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            placeholder={allCategories.length > 0 ? "Or type a new category…" : "e.g. Hotels, Restaurants…"}
            className="w-full border-2 border-zinc-700 bg-zinc-800 px-3 py-2 text-sm text-zinc-100 placeholder:text-zinc-600 focus:border-blue-500 focus:outline-none transition-colors"
          />
        </div>

        {/* Invisible */}
        <label className="flex items-start gap-2 cursor-pointer">
          <input
            type="checkbox"
            checked={invisible}
            onChange={(e) => setInvisible(e.target.checked)}
            className="mt-0.5"
          />
          <span className="flex flex-col gap-0.5">
            <span className="text-[10px] font-bold uppercase tracking-widest text-zinc-500">Invisible pin</span>
            <span className="text-[10px] uppercase tracking-wide text-zinc-600 leading-relaxed">
              Shown as a dot here, hidden in the embed. Use it over things already on the map.
            </span>
          </span>
        </label>

        {/* Color */}
        <div className="flex flex-col gap-2">
          <label className="text-[10px] font-bold uppercase tracking-widest text-zinc-500">Pin Color</label>
          <div className="flex items-center gap-1.5 flex-wrap">
            {PRESET_COLORS.map((c) => (
              <button
                key={c}
                onClick={() => setColor(c)}
                className="w-6 h-6 border-2 transition-all hover:scale-110"
                style={{
                  backgroundColor: c,
                  borderColor: color === c ? "#ffffff" : "transparent",
                  boxShadow: color === c ? `0 0 0 1px rgba(255,255,255,0.3)` : "none",
                }}
                aria-label={`Set color ${c}`}
              />
            ))}
            <label
              className="w-6 h-6 border-2 border-dashed border-zinc-600 flex items-center justify-center cursor-pointer hover:border-zinc-400 overflow-hidden relative transition-colors"
              title="Custom color"
            >
              <span className="text-zinc-400 text-xs leading-none select-none">+</span>
              <input
                type="color"
                value={color}
                onChange={(e) => setColor(e.target.value)}
                className="absolute inset-0 opacity-0 w-full h-full cursor-pointer"
              />
            </label>
          </div>
          {!PRESET_COLORS.includes(color) && (
            <p className="text-xs text-zinc-500">Custom: {color}</p>
          )}
          {iconUrl && !iconName && (
            <p className="text-[10px] uppercase tracking-wide text-zinc-500 leading-relaxed">
              Custom icons keep their own colours. Pick a gallery icon to colour it with the pin.
            </p>
          )}
        </div>

        {/* Outline */}
        <div className="flex flex-col gap-2">
          <label className="text-[10px] font-bold uppercase tracking-widest text-zinc-500">Outline</label>
          <div
            className={`flex items-center gap-1.5 flex-wrap ${outlineApplies ? "" : "opacity-40 pointer-events-none"}`}
            aria-disabled={!outlineApplies}
          >
            {/* None */}
            <button
              type="button"
              onClick={() => setOutlineColor(null)}
              className="w-6 h-6 border-2 relative overflow-hidden bg-zinc-800 transition-all hover:scale-110"
              style={{ borderColor: outlineColor === null ? "#ffffff" : "#52525b" }}
              aria-label="No outline"
              aria-pressed={outlineColor === null}
              title="No outline"
            >
              <span
                aria-hidden
                className="absolute left-1/2 top-1/2 w-[140%] h-0.5 bg-red-500 -translate-x-1/2 -translate-y-1/2 -rotate-45"
              />
            </button>
            {OUTLINE_PRESETS.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setOutlineColor(c)}
                className="w-6 h-6 border-2 transition-all hover:scale-110"
                style={{
                  backgroundColor: c,
                  borderColor: outlineColor === c ? "#3b82f6" : "#52525b",
                }}
                aria-label={`Set outline ${c}`}
                aria-pressed={outlineColor === c}
              />
            ))}
            <label
              className="w-6 h-6 border-2 border-dashed border-zinc-600 flex items-center justify-center cursor-pointer hover:border-zinc-400 overflow-hidden relative transition-colors"
              style={
                outlineColor && !OUTLINE_PRESETS.includes(outlineColor)
                  ? { backgroundColor: outlineColor, borderStyle: "solid", borderColor: "#3b82f6" }
                  : undefined
              }
              title="Custom outline colour"
            >
              <span className="text-zinc-400 text-xs leading-none select-none mix-blend-difference">+</span>
              <input
                type="color"
                value={outlineColor ?? "#ffffff"}
                onChange={(e) => setOutlineColor(e.target.value)}
                className="absolute inset-0 opacity-0 w-full h-full cursor-pointer"
              />
            </label>
          </div>
          {!outlineApplies && (
            <p className="text-[10px] uppercase tracking-wide text-zinc-500 leading-relaxed">
              Outlines apply to the default pin and gallery icons, not custom uploads.
            </p>
          )}
        </div>

        <IconUploader
          currentIconUrl={iconUrl}
          color={color}
          outlineColor={outlineColor}
          iconName={iconName}
          iconBody={iconBody}
          onUpload={(url) => {
            setIconUrl(url);
            setIconName(null);
            setIconBody(null);
          }}
          onPickGallery={(icon: GalleryIcon) => {
            setIconName(iconRef(icon.style, icon.name));
            setIconBody(icon.body);
            setIconUrl(null);
          }}
          onClear={() => {
            setIconUrl(null);
            setIconName(null);
            setIconBody(null);
          }}
        />

        {/* Position */}
        <div className="flex flex-col gap-2">
          <div className="flex items-baseline justify-between">
            <p className="text-[10px] font-bold uppercase tracking-widest text-zinc-500">Position</p>
            <span className="font-mono text-[11px] tabular-nums text-zinc-400">
              <span className="text-zinc-600">X</span> {pin.xPercent.toFixed(1)}%
              <span className="text-zinc-600 ml-2">Y</span> {pin.yPercent.toFixed(1)}%
            </span>
          </div>
          <button
            type="button"
            onClick={onToggleMoving}
            aria-pressed={isMoving}
            className={`h-9 w-full border-2 text-[10px] font-bold uppercase tracking-widest transition-colors flex items-center justify-center gap-2 ${
              isMoving
                ? "bg-amber-500 border-amber-500 text-zinc-950 hover:bg-amber-400 hover:border-amber-400"
                : "bg-zinc-800 border-zinc-600 text-zinc-200 hover:bg-zinc-700 hover:border-zinc-500"
            }`}
          >
            <span aria-hidden className="text-sm leading-none">{isMoving ? "✓" : "✥"}</span>
            {isMoving ? "Done" : "Edit position"}
          </button>
          {isMoving && (
            <p className="text-[10px] uppercase tracking-wide text-amber-400/90 leading-relaxed">
              Drag the pin on the map. Other pins are locked · Esc to finish
            </p>
          )}
        </div>
      </div>

      <div className="p-4 border-t-2 border-zinc-800 flex flex-col gap-2">
        {saveError && <p className="text-xs text-red-400">{saveError}</p>}
        <Button
          size="sm"
          className="w-full"
          disabled={!dirty || saving}
          onClick={handleSave}
        >
          {saving ? "Saving…" : "Save changes"}
        </Button>
        {/* Inline confirmation: native confirm() popups are blocked in some embedded browsers */}
        {confirmingDelete ? (
          <div className="flex flex-col gap-2" role="alert">
            <p className="text-[10px] uppercase tracking-wide text-red-400 leading-relaxed">
              Delete this pin? This can&apos;t be undone.
            </p>
            <div className="flex gap-2">
              <Button variant="danger" size="sm" className="flex-1" onClick={() => onDelete(pin.id)}>
                Delete
              </Button>
              <Button
                variant="secondary"
                size="sm"
                className="flex-1"
                onClick={() => setConfirmingDelete(false)}
              >
                Cancel
              </Button>
            </div>
          </div>
        ) : (
          <Button
            variant="danger"
            size="sm"
            className="w-full"
            onClick={() => setConfirmingDelete(true)}
          >
            Delete Pin
          </Button>
        )}
      </div>
    </aside>
  );
}
