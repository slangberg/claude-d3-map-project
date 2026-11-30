"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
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

interface DeleteMapDialogProps {
  mapId: string;
  mapTitle: string;
  /** Where to go after deleting (e.g. "/" from the editor). Omit to stay and refresh. */
  redirectTo?: string;
  /** Element that opens the dialog. Omit and use `open`/`onOpenChange` to control it instead. */
  trigger?: React.ReactNode;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}

/**
 * Confirms, then deletes the map, its pins, and its images from storage
 * (DELETE /api/maps/[id]).
 */
export function DeleteMapDialog({ mapId, mapTitle, redirectTo, trigger, open, onOpenChange }: DeleteMapDialogProps) {
  const router = useRouter();
  const [deleting, setDeleting] = useState(false);

  const remove = async () => {
    setDeleting(true);
    const res = await fetch(`/api/maps/${mapId}`, { method: "DELETE" });
    // 404 means it's already gone, which is what the user wanted.
    if (!res.ok && res.status !== 404) {
      toast.error("Couldn't delete the map. Try again.");
      setDeleting(false);
      return;
    }
    toast.success(`Deleted “${mapTitle}”`);
    onOpenChange?.(false);
    if (redirectTo) router.push(redirectTo);
    router.refresh();
  };

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      {trigger && <AlertDialogTrigger asChild>{trigger}</AlertDialogTrigger>}
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Delete “{mapTitle}”?</AlertDialogTitle>
          <AlertDialogDescription>
            The map, all of its pins and its uploaded images will be permanently deleted. Embeds of this map will stop
            working.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={deleting}>Cancel</AlertDialogCancel>
          <AlertDialogAction
            variant="destructive"
            disabled={deleting}
            onClick={(e) => {
              e.preventDefault(); // keep the dialog open until the request finishes
              remove();
            }}
          >
            {deleting ? "Deleting…" : "Delete map"}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
