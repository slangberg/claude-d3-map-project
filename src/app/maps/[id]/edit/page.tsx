import { notFound, redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/authz";
import { MapEditor } from "@/components/editor/MapEditor";
import { MapData, toIconAnchor } from "@/types";

export default async function EditMapPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  const user = await getCurrentUser();
  if (!user) redirect(`/sign-in?next=/maps/${id}/edit`);

  // Only the owner can edit; anyone else gets a 404.
  const map = await prisma.map.findFirst({
    where: { id, userId: user.id },
    include: { pins: { orderBy: { order: "asc" } } },
  });

  if (!map) notFound();

  const mapData: MapData = {
    ...map,
    createdAt: map.createdAt.toISOString(),
    updatedAt: map.updatedAt.toISOString(),
    pins: map.pins.map((p) => ({
      ...p,
      iconAnchor: toIconAnchor(p.iconAnchor),
      createdAt: undefined as unknown as string,
      updatedAt: undefined as unknown as string,
    })),
  };

  return <MapEditor initialMap={mapData} />;
}
