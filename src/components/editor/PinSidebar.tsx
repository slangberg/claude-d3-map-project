"use client";

import { useState, useEffect, useRef } from "react";
import { CheckIcon, MapPinPlusIcon, MoveIcon, Trash2Icon, XIcon } from "lucide-react";
import { toast } from "sonner";
import { PinData } from "@/types";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Spinner } from "@/components/ui/spinner";
import { Kbd, KbdGroup } from "@/components/ui/kbd";
import { Separator } from "@/components/ui/separator";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import {
  Field,
  FieldContent,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
  FieldSet,
  FieldLegend,
} from "@/components/ui/field";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { ColorSwatchPicker } from "@/components/common/ColorSwatchPicker";
import { IconUploader } from "./IconUploader";
import { GalleryIcon, IconIndex, IconStyle, iconRef } from "@/lib/materialIcons";

export const PRESET_COLORS = ["#ef4444", "#f97316", "#eab308", "#22c55e", "#3b82f6", "#8b5cf6", "#ec4899", "#64748b"];

const OUTLINE_PRESETS = ["#ffffff", "#000000"];

interface PinSidebarProps {
  pin: PinData | null;
  allCategories: string[];
  onUpdate: (id: string, data: Partial<PinData>) => void | Promise<void>;
  onDelete: (id: string) => void;
  onClose: () => void;
  isMoving: boolean;
  onToggleMoving: () => void;
  /** Override the gallery icon loader (Storybook) */
  loadIcons?: (style: IconStyle) => Promise<IconIndex>;
}

export function PinSidebar({
  pin,
  allCategories,
  onUpdate,
  onDelete,
  onClose,
  isMoving,
  onToggleMoving,
  loadIcons,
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
    }
    // Reset the form only when a different pin is selected
    // eslint-disable-next-line react-hooks/exhaustive-deps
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
    if (!pin || !dirty || saving) return;
    setSaving(true);
    setSaveError(null);
    try {
      // A pin has an uploaded icon or a gallery icon, never both
      await onUpdate(pin.id, { title, content, category, color, outlineColor, invisible, iconUrl, iconName });
      toast.success("Pin saved");
    } catch (e) {
      setSaveError(e instanceof Error ? e.message : "Save failed");
    } finally {
      setSaving(false);
    }
  };

  // ⌘S / Ctrl+S saves the pin
  const saveRef = useRef(handleSave);
  useEffect(() => {
    saveRef.current = handleSave;
  });
  useEffect(() => {
    if (!pin) return;
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "s") {
        e.preventDefault();
        saveRef.current();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [pin]);

  if (!pin) {
    return (
      <aside className="hidden w-80 shrink-0 border-l bg-card md:flex">
        <Empty>
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <MapPinPlusIcon />
            </EmptyMedia>
            <EmptyTitle>No pin selected</EmptyTitle>
            <EmptyDescription>Click on the map to place a pin, or select an existing pin to edit it.</EmptyDescription>
          </EmptyHeader>
        </Empty>
      </aside>
    );
  }

  return (
    <aside className="flex w-full shrink-0 flex-col border-t bg-card max-md:max-h-[55vh] md:w-80 md:border-t-0 md:border-l">
      <div className="flex h-12 shrink-0 items-center justify-between border-b px-4">
        <div className="flex items-center gap-2">
          <h2 className="text-sm font-semibold">Edit pin</h2>
          {dirty && (
            <Badge variant="outline" className="border-warning/40 bg-warning/10 text-warning">
              Unsaved
            </Badge>
          )}
        </div>
        <Button variant="ghost" size="icon-sm" onClick={onClose} aria-label="Close">
          <XIcon />
        </Button>
      </div>

      <div className="flex-1 overflow-y-auto p-4">
        <FieldGroup className="gap-5">
          <Field>
            <FieldLabel htmlFor="pin-title">Title</FieldLabel>
            <Input id="pin-title" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Pin title" />
          </Field>

          <Field>
            <FieldLabel htmlFor="pin-content">Tooltip content</FieldLabel>
            <Textarea
              id="pin-content"
              rows={4}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Describe this location…"
            />
          </Field>

          <Field>
            <FieldLabel htmlFor="pin-category">Category</FieldLabel>
            {allCategories.length > 0 && (
              <ToggleGroup
                type="single"
                variant="outline"
                size="sm"
                spacing={1}
                value={allCategories.includes(category) ? category : ""}
                onValueChange={(v) => setCategory(v)}
                className="flex-wrap"
                aria-label="Existing categories"
              >
                {allCategories.map((c) => (
                  <ToggleGroupItem
                    key={c}
                    value={c}
                    className="h-6 rounded-full px-2.5 text-xs data-[state=on]:border-primary data-[state=on]:bg-primary/15"
                  >
                    {c}
                  </ToggleGroupItem>
                ))}
              </ToggleGroup>
            )}
            <Input
              id="pin-category"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              placeholder={allCategories.length > 0 ? "Or type a new category…" : "e.g. Hotels, Restaurants…"}
            />
          </Field>

          <Separator />

          <FieldSet className="gap-3">
            <FieldLegend variant="label">Pin colour</FieldLegend>
            <ColorSwatchPicker label="Pin colour" value={color} onChange={(c) => c && setColor(c)} presets={PRESET_COLORS} />
            {iconUrl && !iconName && (
              <FieldDescription>Custom icons keep their own colours. Pick a gallery icon to colour it with the pin.</FieldDescription>
            )}
          </FieldSet>

          <FieldSet className="gap-3">
            <FieldLegend variant="label">Outline</FieldLegend>
            <ColorSwatchPicker
              label="Outline colour"
              value={outlineColor}
              onChange={setOutlineColor}
              presets={OUTLINE_PRESETS}
              allowNone
              disabled={!outlineApplies}
            />
            {!outlineApplies && (
              <FieldDescription>Outlines apply to the default pin and gallery icons, not custom uploads.</FieldDescription>
            )}
          </FieldSet>

          <FieldSet className="gap-3">
            <FieldLegend variant="label">Icon</FieldLegend>
            <IconUploader
              currentIconUrl={iconUrl}
              color={color}
              outlineColor={outlineColor}
              iconName={iconName}
              iconBody={iconBody}
              loadIcons={loadIcons}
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
          </FieldSet>

          <Field orientation="horizontal">
            <FieldContent>
              <FieldLabel htmlFor="pin-invisible">Invisible pin</FieldLabel>
              <FieldDescription>Shown as a dot here, hidden in the embed. Use it over things already on the map.</FieldDescription>
            </FieldContent>
            <Switch id="pin-invisible" checked={invisible} onCheckedChange={setInvisible} />
          </Field>

          <Separator />

          <FieldSet className="gap-3">
            <div className="flex items-baseline justify-between">
              <FieldLegend variant="label" className="mb-0">
                Position
              </FieldLegend>
              <span className="font-mono text-xs text-muted-foreground tabular-nums">
                X {pin.xPercent.toFixed(1)}% · Y {pin.yPercent.toFixed(1)}%
              </span>
            </div>
            <Button
              variant={isMoving ? "default" : "outline"}
              onClick={onToggleMoving}
              aria-pressed={isMoving}
              className={isMoving ? "bg-warning text-black hover:bg-warning/85" : undefined}
            >
              {isMoving ? <CheckIcon /> : <MoveIcon />}
              {isMoving ? "Done" : "Edit position"}
            </Button>
            {isMoving && (
              <FieldDescription className="text-warning">
                Drag the pin on the map. Other pins are locked. Press <Kbd>Esc</Kbd> to finish.
              </FieldDescription>
            )}
          </FieldSet>
        </FieldGroup>
      </div>

      <div className="flex shrink-0 flex-col gap-2 border-t p-4">
        {saveError && <FieldError>{saveError}</FieldError>}
        <div className="flex gap-2">
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button variant="destructive" size="icon" aria-label="Delete pin">
                <Trash2Icon />
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent size="sm">
              <AlertDialogHeader>
                <AlertDialogTitle>Delete this pin?</AlertDialogTitle>
                <AlertDialogDescription>“{pin.title || "Untitled pin"}” will be removed. This can&apos;t be undone.</AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Cancel</AlertDialogCancel>
                <AlertDialogAction variant="destructive" onClick={() => onDelete(pin.id)}>
                  Delete
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
          <Button className="flex-1" disabled={!dirty || saving} onClick={handleSave}>
            {saving && <Spinner />}
            {saving ? "Saving…" : "Save changes"}
            {!saving && (
              <KbdGroup className="ml-1 hidden opacity-70 md:inline-flex">
                <Kbd className="bg-primary-foreground/15 text-primary-foreground">⌘S</Kbd>
              </KbdGroup>
            )}
          </Button>
        </div>
      </div>
    </aside>
  );
}
