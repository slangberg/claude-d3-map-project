"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

interface DeleteMapButtonProps {
  mapId: string;
  mapTitle: string;
  /** Where to go after deleting (e.g. "/" from the editor). Omit to stay and refresh. */
  redirectTo?: string;
  /** Short one-line confirmation, for tight spaces like the editor toolbar. */
  compact?: boolean;
}

/**
 * Delete with a two-step inline confirmation. Deleting removes the map and its
 * pins from the database and its images from storage (DELETE /api/maps/[id]).
 */
export function DeleteMapButton({ mapId, mapTitle, redirectTo, compact = false }: DeleteMapButtonProps) {
  const router = useRouter();
  const [confirming, setConfirming] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const remove = async () => {
    setDeleting(true);
    setError(null);
    const res = await fetch(`/api/maps/${mapId}`, { method: "DELETE" });
    // 404 means it's already gone, which is what the user wanted.
    if (!res.ok && res.status !== 404) {
      setError("Couldn't delete the map. Try again.");
      setDeleting(false);
      return;
    }
    if (redirectTo) router.push(redirectTo);
    router.refresh();
  };

  if (!confirming) {
    return (
      <button
        type="button"
        onClick={() => setConfirming(true)}
        aria-label={`Delete map “${mapTitle}”`}
        className="text-[10px] font-bold uppercase tracking-widest text-zinc-500 hover:text-red-400 transition-colors"
      >
        Delete
      </button>
    );
  }

  return (
    <div
      role="group"
      aria-label={`Confirm deleting “${mapTitle}”`}
      className={`flex items-center gap-2 ${compact ? "shrink-0" : "flex-wrap"}`}
    >
      <span className="whitespace-nowrap text-[10px] uppercase tracking-widest text-zinc-400">
        {compact ? "Delete map?" : <>Delete map, pins &amp; images?</>}
      </span>
      <button
        type="button"
        onClick={remove}
        disabled={deleting}
        className="border-2 border-red-700 bg-red-700 px-2 py-1 text-[10px] font-bold uppercase tracking-widest text-white hover:bg-red-600 hover:border-red-600 disabled:opacity-50 transition-colors"
      >
        {deleting ? "Deleting…" : "Delete"}
      </button>
      <button
        type="button"
        autoFocus
        onClick={() => {
          setConfirming(false);
          setError(null);
        }}
        disabled={deleting}
        className="border-2 border-zinc-700 px-2 py-1 text-[10px] font-bold uppercase tracking-widest text-zinc-300 hover:border-zinc-500 disabled:opacity-50 transition-colors"
      >
        Cancel
      </button>
      {error && (
        <p role="alert" className="w-full text-xs text-red-400">
          {error}
        </p>
      )}
    </div>
  );
}
