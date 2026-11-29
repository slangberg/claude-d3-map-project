import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/authz";
import { MapCard } from "@/components/ui/MapCard";
import { UserMenu } from "@/components/auth/UserMenu";

// Per-user content from the database: render on every request.
export const dynamic = "force-dynamic";

const primaryLink =
  "border-2 border-blue-600 bg-blue-600 px-4 py-2 text-[10px] font-bold uppercase tracking-widest text-white hover:bg-blue-500 hover:border-blue-500 transition-colors";

export default async function HomePage() {
  const user = await getCurrentUser();

  return (
    <div className="min-h-screen bg-zinc-950">
      <header className="bg-zinc-900 border-b-2 border-zinc-800 px-6 py-4 flex items-center justify-between gap-3">
        <h1 className="text-base font-black text-zinc-100 uppercase tracking-widest">SVG Map Builder</h1>
        {user ? (
          <div className="flex items-center gap-3">
            <Link href="/maps/new" className={primaryLink}>
              + New Map
            </Link>
            <UserMenu name={user.name} email={user.email} />
          </div>
        ) : (
          <Link href="/sign-in" className={primaryLink}>
            Sign in
          </Link>
        )}
      </header>

      <main className="max-w-6xl mx-auto px-6 py-8">{user ? <MapList userId={user.id} /> : <Landing />}</main>
    </div>
  );
}

function Landing() {
  return (
    <div className="flex flex-col items-center justify-center py-32 text-center">
      <div className="w-16 h-16 border-2 border-zinc-700 bg-zinc-800 flex items-center justify-center text-3xl mb-5">🗺️</div>
      <h2 className="text-xl font-black text-zinc-200 uppercase tracking-wide mb-2">Interactive maps, embedded anywhere</h2>
      <p className="text-zinc-500 mb-8 max-w-md text-sm leading-relaxed">
        Upload an image, place annotated pins, and drop the result into any website with one line of embed code.
      </p>
      <Link href="/sign-in" className={primaryLink}>
        Get started
      </Link>
    </div>
  );
}

async function MapList({ userId }: { userId: string }) {
  const maps = await prisma.map.findMany({
    where: { userId },
    select: { id: true, title: true, backgroundUrl: true, updatedAt: true },
    orderBy: { updatedAt: "desc" },
  });

  if (maps.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-32 text-center">
        <div className="w-16 h-16 border-2 border-zinc-700 bg-zinc-800 flex items-center justify-center text-3xl mb-5">🗺️</div>
        <h2 className="text-xl font-black text-zinc-200 uppercase tracking-wide mb-2">No maps yet</h2>
        <p className="text-zinc-500 mb-8 max-w-sm text-sm leading-relaxed">
          Create your first interactive infographic map. Upload an image, place pins, and embed it anywhere.
        </p>
        <Link href="/maps/new" className={primaryLink}>
          Create your first map
        </Link>
      </div>
    );
  }

  return (
    <>
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-[10px] font-bold uppercase tracking-widest text-zinc-600">
          {maps.length} {maps.length === 1 ? "map" : "maps"}
        </h2>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        {maps.map((m) => (
          <MapCard key={m.id} map={{ ...m, updatedAt: m.updatedAt.toISOString() }} />
        ))}
      </div>
    </>
  );
}
