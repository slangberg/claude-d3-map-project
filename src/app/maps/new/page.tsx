"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { BackgroundUploader } from "@/components/editor/BackgroundUploader";
import { Input } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";

interface UploadResult {
  url: string;
  width: number;
  height: number;
}

export default function NewMapPage() {
  const router = useRouter();
  const [title, setTitle] = useState("My Map");
  const [upload, setUpload] = useState<UploadResult | null>(null);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleCreate = async () => {
    if (!upload) return;
    setCreating(true);
    setError(null);
    try {
      const res = await fetch("/api/maps", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          backgroundUrl: upload.url,
          backgroundWidth: upload.width,
          backgroundHeight: upload.height,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Failed to create map");
      router.push(`/maps/${data.id}/edit`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Error");
      setCreating(false);
    }
  };

  return (
    <div className="min-h-screen bg-zinc-950">
      <div className="max-w-2xl mx-auto px-4 py-12">
        <div className="flex items-center gap-3 mb-8">
          <Link href="/" className="text-zinc-500 hover:text-zinc-300 text-xs uppercase tracking-widest transition-colors">
            ← Back
          </Link>
          <span className="text-zinc-700">/</span>
          <h1 className="text-base font-black text-zinc-100 uppercase tracking-wide">New Map</h1>
        </div>

        <div className="flex flex-col gap-6">
          <Input
            label="Map Title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="My Map"
          />

          {upload ? (
            <div className="border-2 border-emerald-800/60 bg-emerald-950/30 p-4 flex items-center gap-4">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={upload.url} alt="Preview" className="w-20 h-14 object-cover" />
              <div className="flex-1 text-sm text-emerald-400">
                Image uploaded — {upload.width} × {upload.height}px
              </div>
              <Button variant="ghost" size="sm" onClick={() => setUpload(null)}>
                Change
              </Button>
            </div>
          ) : (
            <BackgroundUploader onUpload={setUpload} />
          )}

          {error && <p className="text-sm text-red-400">{error}</p>}

          <Button
            onClick={handleCreate}
            disabled={!upload || !title.trim() || creating}
            className="self-end"
          >
            {creating ? "Creating..." : "Create Map & Edit"}
          </Button>
        </div>
      </div>
    </div>
  );
}
