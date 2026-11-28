import { mkdir, readFile, rm, writeFile } from "fs/promises";
import path from "path";
import {
  DeleteObjectsCommand,
  GetObjectCommand,
  NoSuchKey,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";

/**
 * Object storage for uploads.
 *
 * - "r2": Cloudflare R2 through its S3-compatible API. Used whenever the R2_*
 *   env vars are set, and required on Vercel.
 * - "local": files in `.uploads/`, served by /api/uploads/local/[...key].
 *   Lets local development work without a Cloudflare account.
 *
 * Both drivers use the same flow: presign → browser PUT → server reads back.
 */

const CACHE_CONTROL = "public, max-age=31536000, immutable"; // keys are never reused
const PRESIGN_EXPIRY_SECONDS = 300;
const LOCAL_ROOT = path.join(process.cwd(), ".uploads");
const LOCAL_URL_PREFIX = "/api/uploads/local/";

interface R2Config {
  accountId: string;
  accessKeyId: string;
  secretAccessKey: string;
  bucket: string;
  publicBaseUrl: string;
}

function r2Config(): R2Config | null {
  const {
    R2_ACCOUNT_ID: accountId,
    R2_ACCESS_KEY_ID: accessKeyId,
    R2_SECRET_ACCESS_KEY: secretAccessKey,
    R2_BUCKET: bucket,
    ASSET_PUBLIC_BASE_URL: publicBaseUrl,
  } = process.env;
  if (accountId && accessKeyId && secretAccessKey && bucket && publicBaseUrl) {
    return { accountId, accessKeyId, secretAccessKey, bucket, publicBaseUrl: publicBaseUrl.replace(/\/+$/, "") };
  }
  if (process.env.VERCEL) {
    throw new Error(
      "R2 storage is not configured. Set R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, R2_BUCKET and ASSET_PUBLIC_BASE_URL.",
    );
  }
  return null;
}

let client: S3Client | undefined;
function r2Client(config: R2Config): S3Client {
  client ??= new S3Client({
    region: "auto",
    endpoint: `https://${config.accountId}.r2.cloudflarestorage.com`,
    credentials: { accessKeyId: config.accessKeyId, secretAccessKey: config.secretAccessKey },
  });
  return client;
}

export function storageDriver(): "r2" | "local" {
  return r2Config() ? "r2" : "local";
}

export interface PresignedUpload {
  url: string;
  /** Headers the browser must send with the PUT; they're part of the signature. */
  headers: Record<string, string>;
}

export async function presignUpload(key: string, contentType: string, size: number): Promise<PresignedUpload> {
  const headers = { "Content-Type": contentType, "Cache-Control": CACHE_CONTROL };
  const config = r2Config();
  if (!config) {
    return { url: `${LOCAL_URL_PREFIX}${key}`, headers };
  }
  const url = await getSignedUrl(
    r2Client(config),
    new PutObjectCommand({
      Bucket: config.bucket,
      Key: key,
      ContentType: contentType,
      ContentLength: size,
      CacheControl: CACHE_CONTROL,
    }),
    { expiresIn: PRESIGN_EXPIRY_SECONDS },
  );
  return { url, headers };
}

/** Reads an uploaded object. Returns null if it doesn't exist. */
export async function readObject(key: string): Promise<Buffer | null> {
  const config = r2Config();
  if (!config) {
    try {
      return await readFile(localPath(key));
    } catch {
      return null;
    }
  }
  try {
    const res = await r2Client(config).send(new GetObjectCommand({ Bucket: config.bucket, Key: key }));
    return Buffer.from(await res.Body!.transformToByteArray());
  } catch (err) {
    if (err instanceof NoSuchKey) return null;
    throw err;
  }
}

export async function deleteObjects(keys: string[]): Promise<void> {
  if (keys.length === 0) return;
  const config = r2Config();
  if (!config) {
    await Promise.all(keys.map((key) => rm(localPath(key), { force: true })));
    return;
  }
  await r2Client(config).send(
    new DeleteObjectsCommand({
      Bucket: config.bucket,
      Delete: { Objects: keys.map((Key) => ({ Key })), Quiet: true },
    }),
  );
}

export function publicUrl(key: string): string {
  const config = r2Config();
  return config ? `${config.publicBaseUrl}/${key}` : `${LOCAL_URL_PREFIX}${key}`;
}

/** The storage key for a URL this app produced, or null for anything else. */
export function keyFromPublicUrl(url: string): string | null {
  const config = r2Config();
  const prefix = config ? `${config.publicBaseUrl}/` : LOCAL_URL_PREFIX;
  if (!url.startsWith(prefix)) return null;
  const key = url.slice(prefix.length);
  return isValidKey(key) ? key : null;
}

const KEY_PATTERN = /^(backgrounds|icons)\/[0-9a-f-]{36}\.(png|jpg|webp|svg)$/;
export function isValidKey(key: string): boolean {
  return KEY_PATTERN.test(key);
}

// ── Local driver only ────────────────────────────────────────────────────────

function localPath(key: string): string {
  if (!isValidKey(key)) throw new Error("Invalid storage key");
  return path.join(LOCAL_ROOT, key);
}

export async function writeLocalObject(key: string, body: Buffer): Promise<void> {
  if (r2Config()) throw new Error("Local storage is disabled when R2 is configured");
  const file = localPath(key);
  await mkdir(path.dirname(file), { recursive: true });
  await writeFile(file, body);
}

export async function readLocalObject(key: string): Promise<Buffer | null> {
  if (r2Config()) return null;
  return readObject(key);
}
