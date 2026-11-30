"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeftIcon, ArrowRightIcon, CheckCircle2Icon } from "lucide-react";
import { BackgroundUploader } from "@/components/editor/BackgroundUploader";
import { AppHeader } from "@/components/common/AppHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import type { UploadedAsset as UploadResult } from "@/lib/uploadAsset";

export default function NewMapPage() {
  const router = useRouter();
  const [title, setTitle] = useState("My Map");
  const [upload, setUpload] = useState<UploadResult | null>(null);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleCreate = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!upload || !title.trim()) return;
    setCreating(true);
    setError(null);
    try {
      const res = await fetch("/api/maps", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          backgroundUrl: upload.url,
          backgroundWidth: upload.width,
          backgroundHeight: upload.height,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Failed to create map");
      router.push(`/maps/${data.id}/edit`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Error");
      setCreating(false);
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <AppHeader title={<span className="text-sm font-medium">New map</span>}>
        <Button variant="ghost" size="sm" asChild>
          <Link href="/">
            <ArrowLeftIcon /> Back to maps
          </Link>
        </Button>
      </AppHeader>

      <main className="mx-auto max-w-2xl px-4 py-10">
        <form onSubmit={handleCreate}>
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Create a map</CardTitle>
              <CardDescription>Give it a name and upload the image your pins will sit on.</CardDescription>
            </CardHeader>
            <CardContent>
              <FieldGroup>
                <Field>
                  <FieldLabel htmlFor="map-title">Title</FieldLabel>
                  <Input id="map-title" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="My Map" />
                </Field>
                <Field>
                  <FieldLabel>Background image</FieldLabel>
                  {upload ? (
                    <div className="flex items-center gap-4 rounded-xl border bg-muted/40 p-3">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={upload.url} alt="Preview" className="h-16 w-24 rounded-md object-cover" />
                      <div className="flex-1 text-sm">
                        <p className="flex items-center gap-1.5 font-medium text-success">
                          <CheckCircle2Icon className="size-4" /> Image uploaded
                        </p>
                        <p className="text-muted-foreground">
                          {upload.width} × {upload.height}px
                        </p>
                      </div>
                      <Button type="button" variant="ghost" size="sm" onClick={() => setUpload(null)}>
                        Change
                      </Button>
                    </div>
                  ) : (
                    <BackgroundUploader onUpload={setUpload} />
                  )}
                </Field>
                {error && <FieldError>{error}</FieldError>}
              </FieldGroup>
            </CardContent>
            <CardFooter className="justify-end">
              <Button type="submit" disabled={!upload || !title.trim() || creating}>
                {creating ? <Spinner /> : null}
                {creating ? "Creating…" : "Create & edit"}
                {!creating && <ArrowRightIcon />}
              </Button>
            </CardFooter>
          </Card>
        </form>
      </main>
    </div>
  );
}
