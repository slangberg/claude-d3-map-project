import Link from "next/link";
import { MapIcon, PlusIcon } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/authz";
import { MapCard } from "@/components/common/MapCard";
import { AppHeader } from "@/components/common/AppHeader";
import { ThemeToggle } from "@/components/common/ThemeToggle";
import { UserMenu } from "@/components/auth/UserMenu";
import { Button } from "@/components/ui/button";
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";

// Per-user content from the database: render on every request.
export const dynamic = "force-dynamic";

export default async function HomePage() {
  const user = await getCurrentUser();

  return (
    <div className="min-h-screen bg-background">
      <AppHeader>
        {user ? (
          <>
            <Button asChild>
              <Link href="/maps/new">
                <PlusIcon /> New map
              </Link>
            </Button>
            <UserMenu name={user.name} email={user.email} />
          </>
        ) : (
          <>
            <ThemeToggle />
            <Button asChild>
              <Link href="/sign-in">Sign in</Link>
            </Button>
          </>
        )}
      </AppHeader>

      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">{user ? <MapList userId={user.id} /> : <Landing />}</main>
    </div>
  );
}

function Landing() {
  return (
    <Empty className="py-24">
      <EmptyHeader>
        <EmptyMedia variant="icon" className="size-12 rounded-xl bg-primary/15 text-primary [&_svg:not([class*='size-'])]:size-6">
          <MapIcon />
        </EmptyMedia>
        <EmptyTitle className="text-2xl font-semibold">Interactive maps, embedded anywhere</EmptyTitle>
        <EmptyDescription>
          Upload an image, place annotated pins, and drop the result into any website with one line of embed code.
        </EmptyDescription>
      </EmptyHeader>
      <EmptyContent>
        <Button size="lg" asChild>
          <Link href="/sign-in">Get started</Link>
        </Button>
      </EmptyContent>
    </Empty>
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
      <Empty className="border py-24">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <MapIcon />
          </EmptyMedia>
          <EmptyTitle>No maps yet</EmptyTitle>
          <EmptyDescription>
            Create your first interactive map. Upload an image, place pins, and embed it anywhere.
          </EmptyDescription>
        </EmptyHeader>
        <EmptyContent>
          <Button asChild>
            <Link href="/maps/new">
              <PlusIcon /> Create your first map
            </Link>
          </Button>
        </EmptyContent>
      </Empty>
    );
  }

  return (
    <>
      <div className="mb-6 flex items-baseline justify-between">
        <h1 className="text-xl font-semibold tracking-tight">Your maps</h1>
        <p className="text-sm text-muted-foreground">
          {maps.length} {maps.length === 1 ? "map" : "maps"}
        </p>
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {maps.map((m) => (
          <MapCard key={m.id} map={{ ...m, updatedAt: m.updatedAt.toISOString() }} />
        ))}
      </div>
    </>
  );
}
