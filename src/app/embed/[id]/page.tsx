import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { MapViewer } from "@/components/viewer/MapViewer";
import { MapData } from "@/types";
import { withIconBodies } from "@/lib/iconBodies";

export default async function EmbedPage({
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

  return <MapViewer map={mapData} isEmbed={true} />;
}
