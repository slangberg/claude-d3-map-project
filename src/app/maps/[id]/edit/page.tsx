import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { MapEditor } from "@/components/editor/MapEditor";
import { MapData } from "@/types";

export default async function EditMapPage({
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
    pins: map.pins.map((p) => ({
      ...p,
      createdAt: undefined as unknown as string,
      updatedAt: undefined as unknown as string,
    })),
  };

  return <MapEditor initialMap={mapData} />;
}
