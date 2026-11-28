import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { MapCard } from "@/components/ui/MapCard";

// The map list comes from the database, so render on every request instead of
// once at build time.
export const dynamic = "force-dynamic";

export default async function HomePage() {
  const maps = await prisma.map.findMany({
    select: {
      id: true,
      title: true,
      backgroundUrl: true,
      updatedAt: true,
    },
    orderBy: { updatedAt: "desc" },
  });

  const mapSummaries = maps.map((m) => ({
    ...m,
    updatedAt: m.updatedAt.toISOString(),
  }));

  return (
    <div className="min-h-screen bg-zinc-950">
      <header className="bg-zinc-900 border-b-2 border-zinc-800 px-6 py-4 flex items-center justify-between">
        <h1 className="text-base font-black text-zinc-100 uppercase tracking-widest">SVG Map Builder</h1>
        <Link
          href="/maps/new"
          className="border-2 border-blue-600 bg-blue-600 px-4 py-2 text-[10px] font-bold uppercase tracking-widest text-white hover:bg-blue-500 hover:border-blue-500 transition-colors"
        >
          + New Map
        </Link>
      </header>

      <main className="max-w-6xl mx-auto px-6 py-8">
        {mapSummaries.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-32 text-center">
            <div className="w-16 h-16 border-2 border-zinc-700 bg-zinc-800 flex items-center justify-center text-3xl mb-5">🗺️</div>
            <h2 className="text-xl font-black text-zinc-200 uppercase tracking-wide mb-2">No maps yet</h2>
            <p className="text-zinc-500 mb-8 max-w-sm text-sm leading-relaxed">
              Create your first interactive infographic map. Upload an image, place pins, and embed it anywhere.
            </p>
            <Link
              href="/maps/new"
              className="border-2 border-blue-600 bg-blue-600 px-6 py-2.5 text-xs font-bold uppercase tracking-widest text-white hover:bg-blue-500 hover:border-blue-500 transition-colors"
            >
              Create your first map
            </Link>
          </div>
        ) : (
          <>
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-[10px] font-bold uppercase tracking-widest text-zinc-600">
                {mapSummaries.length} {mapSummaries.length === 1 ? "map" : "maps"}
              </h2>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              {mapSummaries.map((map) => (
                <MapCard key={map.id} map={map} />
              ))}
            </div>
          </>
        )}
      </main>
    </div>
  );
}
