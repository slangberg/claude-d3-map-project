import { notFound } from "next/navigation";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/authz";
import { MapViewer } from "@/components/viewer/MapViewer";
import { EmbedCodeBox } from "@/components/ui/EmbedCodeBox";
import { MapData } from "@/types";
import { withIconBodies } from "@/lib/iconBodies";

export default async function MapPreviewPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  const map = await prisma.map.findUnique({
    where: { id },
    include: { pins: { orderBy: { order: "asc" } } },
  });

  if (!map) notFound();

  // The map is public by link; only its owner sees the Edit button.
  const user = await getCurrentUser();
  const isOwner = !!user && map.userId === user.id;

  const mapData: MapData = {
    ...map,
    createdAt: map.createdAt.toISOString(),
    updatedAt: map.updatedAt.toISOString(),
    pins: (await withIconBodies(map.pins)).map((p) => ({
      ...p,
      createdAt: undefined as unknown as string,
      updatedAt: undefined as unknown as string,
    })),
  };

  return (
    <div className="flex flex-col h-screen overflow-hidden bg-zinc-950">
      <header className="flex items-center gap-3 px-4 py-2.5 border-b border-zinc-800 bg-zinc-900 shrink-0">
        <Link href="/" className="text-zinc-500 hover:text-zinc-300 text-sm transition-colors">
          ← Maps
        </Link>
        <span className="text-zinc-700 text-sm">/</span>
        <h1 className="flex-1 text-sm font-medium text-zinc-200 truncate">{map.title}</h1>
        {isOwner && (
          <Link
            href={`/maps/${id}/edit`}
            className="rounded-md bg-blue-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-blue-500 transition-colors"
          >
            Edit
          </Link>
        )}
      </header>

      <div className="flex flex-1 overflow-hidden">
        <div className="flex-1 min-h-0">
          <MapViewer map={mapData} />
        </div>
        <aside className="w-72 border-l border-zinc-800 bg-zinc-900 p-4 overflow-y-auto shrink-0">
          <h2 className="text-xs font-semibold text-zinc-400 uppercase tracking-wider mb-3">Share & Embed</h2>
          <EmbedCodeBox mapId={id} />
          <div className="mt-5 pt-4 border-t border-zinc-800 text-xs text-zinc-500">
            <p className="font-medium text-zinc-400 mb-2">Pins ({mapData.pins.length})</p>
            <ul className="space-y-1.5">
              {mapData.pins.map((pin) => (
                <li key={pin.id} className="flex items-center gap-2 truncate">
                  <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: pin.color }} />
                  <span className="truncate">{pin.title}</span>
                </li>
              ))}
            </ul>
          </div>
        </aside>
      </div>
    </div>
  );
}
