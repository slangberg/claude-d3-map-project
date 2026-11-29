import Link from "next/link";
import { MapSummary } from "@/types";
import { DeleteMapButton } from "./DeleteMapButton";

interface MapCardProps {
  map: MapSummary;
}

export function MapCard({ map }: MapCardProps) {
  const updatedAt = new Date(map.updatedAt).toLocaleDateString();

  return (
    <div className="group border-2 border-zinc-800 overflow-hidden hover:border-zinc-600 transition-colors bg-zinc-900">
      <div className="relative bg-zinc-800 h-40 overflow-hidden">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={map.backgroundUrl}
          alt={map.title}
          className="w-full h-full object-cover opacity-80 group-hover:opacity-100 transition-opacity duration-200"
        />
      </div>
      <div className="p-4 border-t-2 border-zinc-800">
        <h3 className="font-bold text-zinc-100 truncate">{map.title}</h3>
        <p className="text-[10px] uppercase tracking-widest text-zinc-600 mt-1">Updated {updatedAt}</p>
        <div className="flex gap-2 mt-4">
          <Link
            href={`/maps/${map.id}`}
            className="flex-1 text-center border-2 border-zinc-700 px-3 py-1.5 text-[10px] font-bold uppercase tracking-widest text-zinc-400 hover:border-zinc-500 hover:text-zinc-200 transition-colors"
          >
            Preview
          </Link>
          <Link
            href={`/maps/${map.id}/edit`}
            className="flex-1 text-center border-2 border-blue-600 bg-blue-600 px-3 py-1.5 text-[10px] font-bold uppercase tracking-widest text-white hover:bg-blue-500 hover:border-blue-500 transition-colors"
          >
            Edit
          </Link>
        </div>
        <div className="mt-3 flex justify-end">
          <DeleteMapButton mapId={map.id} mapTitle={map.title} />
        </div>
      </div>
    </div>
  );
}
