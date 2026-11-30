"use client";

import { useState } from "react";
import Link from "next/link";
import { EllipsisVerticalIcon, EyeIcon, LinkIcon, PencilIcon, Trash2Icon } from "lucide-react";
import { toast } from "sonner";
import { MapSummary } from "@/types";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { DeleteMapDialog } from "./DeleteMapDialog";

interface MapCardProps {
  map: MapSummary;
}

const formatDate = (iso: string) =>
  new Date(iso).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });

export function MapCard({ map }: MapCardProps) {
  const [deleting, setDeleting] = useState(false);

  const copyLink = () =>
    navigator.clipboard
      .writeText(`${window.location.origin}/embed/${map.id}`)
      .then(() => toast.success("Share link copied"), () => toast.error("Couldn't copy the link"));

  return (
    <Card className="group gap-0 overflow-hidden p-0 transition-colors hover:ring-primary/40">
      <Link href={`/maps/${map.id}/edit`} className="relative block aspect-[16/10] overflow-hidden bg-muted">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={map.backgroundUrl}
          alt=""
          className="size-full object-cover opacity-90 transition duration-300 group-hover:scale-[1.03] group-hover:opacity-100"
        />
        <span className="sr-only">Edit {map.title}</span>
      </Link>
      <CardContent className="flex items-center gap-2 p-3">
        <div className="min-w-0 flex-1">
          <h3 className="truncate text-sm font-medium" title={map.title}>
            {map.title}
          </h3>
          <p className="text-xs text-muted-foreground" suppressHydrationWarning>
            Updated {formatDate(map.updatedAt)}
          </p>
        </div>
        <Button variant="ghost" size="icon-sm" asChild>
          <Link href={`/maps/${map.id}`} aria-label={`Preview ${map.title}`}>
            <EyeIcon />
          </Link>
        </Button>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon-sm" aria-label={`More actions for ${map.title}`}>
              <EllipsisVerticalIcon />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-44">
            <DropdownMenuItem asChild>
              <Link href={`/maps/${map.id}/edit`}>
                <PencilIcon /> Edit
              </Link>
            </DropdownMenuItem>
            <DropdownMenuItem asChild>
              <Link href={`/maps/${map.id}`}>
                <EyeIcon /> Preview
              </Link>
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={copyLink}>
              <LinkIcon /> Copy share link
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem variant="destructive" onSelect={() => setDeleting(true)}>
              <Trash2Icon /> Delete
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </CardContent>
      <DeleteMapDialog mapId={map.id} mapTitle={map.title} open={deleting} onOpenChange={setDeleting} />
    </Card>
  );
}
