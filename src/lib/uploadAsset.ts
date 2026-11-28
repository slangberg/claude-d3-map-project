/**
 * Browser-side upload: presign → PUT the file straight to storage (R2, or the
 * local driver in development) → have the server validate it.
 */

export interface UploadedAsset {
  url: string;
  width: number;
  height: number;
}

export async function uploadAsset(
  file: File,
  kind: "background" | "icon",
  onProgress?: (percent: number) => void,
): Promise<UploadedAsset> {
  const presign = await postJson("/api/uploads/presign", {
    kind,
    contentType: file.type,
    size: file.size,
  });

  await putWithProgress(presign.url, file, presign.headers, onProgress);

  return postJson("/api/uploads/complete", { assetId: presign.assetId });
}

async function postJson(url: string, body: unknown) {
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error ?? "Upload failed");
  return data;
}

// fetch() can't report upload progress, so use XMLHttpRequest for the file itself.
function putWithProgress(
  url: string,
  file: File,
  headers: Record<string, string>,
  onProgress?: (percent: number) => void,
): Promise<void> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("PUT", url);
    for (const [name, value] of Object.entries(headers)) xhr.setRequestHeader(name, value);
    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable) onProgress?.(Math.round((e.loaded / e.total) * 100));
    };
    xhr.onload = () => (xhr.status < 300 ? resolve() : reject(new Error("Upload failed")));
    xhr.onerror = () => reject(new Error("Upload failed. Check your connection and try again."));
    xhr.send(file);
  });
}
