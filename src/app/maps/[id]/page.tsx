import { notFound } from "next/navigation";
import Link from "next/link";
import { PencilIcon } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/authz";
import { MapViewer } from "@/components/viewer/MapViewer";
import { EmbedCodeBox } from "@/components/common/EmbedCodeBox";
import { AppHeader } from "@/components/common/AppHeader";
import { ThemeToggle } from "@/components/common/ThemeToggle";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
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
    <div className="flex h-screen flex-col overflow-hidden bg-background">
      <AppHeader title={<h1 className="truncate text-sm font-medium">{map.title}</h1>}>
        <ThemeToggle />
        {isOwner && (
          <Button asChild>
            <Link href={`/maps/${id}/edit`}>
              <PencilIcon /> Edit
            </Link>
          </Button>
        )}
      </AppHeader>

      <div className="flex flex-1 flex-col overflow-hidden md:flex-row">
        <div className="min-h-0 flex-1">
          <MapViewer map={mapData} />
        </div>
        <aside className="flex max-h-[45vh] shrink-0 flex-col gap-5 overflow-y-auto border-t bg-card p-4 md:max-h-none md:w-80 md:border-t-0 md:border-l">
          <section className="flex flex-col gap-3">
            <h2 className="text-sm font-semibold">Share &amp; embed</h2>
            <EmbedCodeBox mapId={id} width={mapData.backgroundWidth} height={mapData.backgroundHeight} />
          </section>
          <Separator />
          <section className="flex flex-col gap-2">
            <h2 className="flex items-center gap-2 text-sm font-semibold">
              Pins <Badge variant="secondary">{mapData.pins.length}</Badge>
            </h2>
            {mapData.pins.length === 0 ? (
              <p className="text-sm text-muted-foreground">This map has no pins yet.</p>
            ) : (
              <ul className="flex flex-col gap-1.5 text-sm">
                {mapData.pins.map((pin) => (
                  <li key={pin.id} className="flex items-center gap-2">
                    <span
                      className="size-2.5 shrink-0 rounded-full ring-1 ring-foreground/20"
                      style={{ backgroundColor: pin.color }}
                    />
                    <span className="truncate">{pin.title}</span>
                    {pin.category && (
                      <span className="ml-auto shrink-0 text-xs text-muted-foreground">{pin.category}</span>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </section>
        </aside>
      </div>
    </div>
  );
}
