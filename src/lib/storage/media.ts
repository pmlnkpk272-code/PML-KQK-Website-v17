/**
 * Uploads for the admin dashboard.
 *
 * Files go straight from the browser to private Vercel Blob storage and are served via `/api/v1/blob/...`, after the server checks
 * that the uploader is a signed-in administrator and that the file type and size are allowed.
 * Content records keep the file's https URL.
 *
 * Older versions kept uploads in the browser's IndexedDB as `media:<id>` references; those can still be
 * read here so the "bring over content saved in this browser" tool can upload them to the server.
 */
import { api } from "@/lib/api/client";

/* ── Legacy (v1–v15) browser storage — read-only ───────────────── */
export const MEDIA_PREFIX = "media:";
export const isMediaRef = (ref?: string) => !!ref && ref.startsWith(MEDIA_PREFIX);

function openLegacyDb(): Promise<IDBDatabase | null> {
  return new Promise((resolve) => {
    try {
      const req = indexedDB.open("pmlkqk-media", 1);
      req.onupgradeneeded = () => req.result.createObjectStore("blobs");
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}
export async function getLegacyMedia(ref: string): Promise<Blob | undefined> {
  if (!isMediaRef(ref)) return undefined;
  const db = await openLegacyDb();
  if (!db) return undefined;
  return new Promise((resolve) => {
    const r = db.transaction("blobs", "readonly").objectStore("blobs").get(ref.slice(MEDIA_PREFIX.length));
    r.onsuccess = () => resolve(r.result as Blob | undefined);
    r.onerror = () => resolve(undefined);
  });
}

const urlCache = new Map<string, string>();
/** Resolve a stored reference into something an <img>/<video> can display. */
export async function resolveMediaUrl(ref?: string): Promise<string | undefined> {
  if (!ref) return undefined;
  if (!isMediaRef(ref)) return ref;
  const cached = urlCache.get(ref);
  if (cached) return cached;
  const blob = await getLegacyMedia(ref);
  if (!blob) return undefined;
  const url = URL.createObjectURL(blob);
  urlCache.set(ref, url);
  return url;
}
/** A file uploaded through the dashboard (as opposed to a pasted link such as YouTube). */
export const isUploadedFile = (url?: string) =>
  !!url &&
  (isMediaRef(url) ||
    /^https:\/\/[\w-]+\.(public|private)\.blob\.vercel-storage\.com\//.test(url) ||
    url.startsWith("/api/v1/files/") ||
    url.startsWith("/api/v1/blob/"));
export const peekMediaUrl = (ref?: string) => (ref && !isMediaRef(ref) ? ref : ref ? urlCache.get(ref) : undefined);

/* ── Rules ─────────────────────────────────────────────────────── */
export const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif"];
export const VIDEO_TYPES = ["video/mp4", "video/webm"];
export const MAX_IMAGE_MB = 8;
export const MAX_VIDEO_MB = 60;
export const FILE_TYPES = ["application/pdf"];
export const MAX_FILE_MB = 20;
export type UploadKind = "image" | "video" | "file";

/** Downscale + re-encode an image in the browser before uploading it. */
export async function compressImage(file: Blob, maxSize = 1800, quality = 0.84): Promise<Blob> {
  if (file.type === "image/gif") return file;
  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    throw new Error("This image could not be read. Please choose a different JPEG, PNG or WEBP file.");
  }
  const scale = Math.min(1, maxSize / Math.max(bitmap.width, bitmap.height));
  const w = Math.round(bitmap.width * scale);
  const h = Math.round(bitmap.height * scale);
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, w, h);
  bitmap.close?.();
  return await new Promise<Blob>((res, rej) =>
    canvas.toBlob((b) => (b ? res(b) : rej(new Error("Image encoding failed"))), "image/webp", quality),
  );
}

export function validateFile(file: File, kind: UploadKind): string | null {
  const types = kind === "image" ? IMAGE_TYPES : kind === "video" ? VIDEO_TYPES : FILE_TYPES;
  const max = kind === "image" ? MAX_IMAGE_MB : kind === "video" ? MAX_VIDEO_MB : MAX_FILE_MB;
  if (!types.includes(file.type)) return `Unsupported file type. Allowed: ${types.map((t) => t.split("/")[1]).join(", ")}`;
  if (file.size > max * 1024 * 1024) return `File is too large (max ${max} MB).`;
  return null;
}

/* ── Documents: common office, PDF, archive and media formats only ── */
export const MAX_DOC_MB = 25;
export const DOC_EXTENSIONS = ["pdf", "doc", "docx", "xls", "xlsx", "csv", "ppt", "pptx", "txt", "rtf", "odt", "ods", "odp", "zip", "rar", "7z", "jpg", "jpeg", "png", "webp", "gif", "mp3", "m4a", "mp4"];
export function validateDocument(file: File): string | null {
  const ext = file.name.split(".").pop()?.toLowerCase() ?? "";
  if (!DOC_EXTENSIONS.includes(ext)) return `"${file.name}" can't be attached: .${ext || "?"} files are not allowed. Allowed: ${DOC_EXTENSIONS.join(", ")}.`;
  if (file.size > MAX_DOC_MB * 1024 * 1024) return `"${file.name}" is too large (max ${MAX_DOC_MB} MB).`;
  if (file.size === 0) return `"${file.name}" is empty.`;
  return null;
}

/** A safe, short file name for storage: letters, digits, dot, dash. */
const safeName = (name: string, fallbackExt: string) => {
  const ext = (name.split(".").pop() || fallbackExt).toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 8) || fallbackExt;
  const base = name.replace(/\.[^.]+$/, "").normalize("NFKD").replace(/[^\w-]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60) || "file";
  return `${base}.${ext}`;
};

let mode: Promise<"blob" | "db"> | null = null;
const uploadMode = () => (mode ??= api.get<{ mode: "blob" | "db" }>("/api/v1/admin/upload").then((r) => r.mode).catch((e) => { mode = null; throw e; }));

/** Sends a file to storage and returns its URL (documents get a download URL). */
export async function uploadBlob(blob: Blob, pathname: string, kind: "image" | "video" | "doc"): Promise<string> {
  const contentType = kind === "doc" ? "application/octet-stream" : blob.type;
  if ((await uploadMode()) === "db") {
    const name = pathname.split("/").pop()!;
    const { id, chunkSize } = await api.post<{ id: string; chunkSize: number }>("/api/v1/admin/upload/db", { action: "start", name, type: contentType, size: blob.size, kind });
    for (let i = 0, idx = 0; i < blob.size; i += chunkSize, idx++) {
      const part = blob.slice(i, i + chunkSize);
      let tries = 0;
      for (;;) {
        const res = await fetch(`/api/v1/admin/upload/db?id=${encodeURIComponent(id)}&idx=${idx}`, { method: "PUT", body: part, headers: { "x-pmlkqk": "1", "content-type": "application/octet-stream" }, credentials: "same-origin" });
        if (res.ok) break;
        if (++tries >= 3) throw new Error(((await res.json().catch(() => ({}))) as { error?: string }).error || "Upload failed.");
      }
    }
    return (await api.post<{ url: string }>("/api/v1/admin/upload/db", { action: "finish", id })).url;
  }
  const { upload } = await import("@vercel/blob/client");
  const r = await upload(pathname, blob, { access: "private", handleUploadUrl: "/api/v1/admin/upload", clientPayload: kind, contentType, headers: { "x-pmlkqk": "1" }, multipart: blob.size > 8 * 1024 * 1024 });
  return `/api/v1/blob/${r.pathname}${kind === "doc" ? "?download=1" : ""}`;
}

/** Uploads an attachment unchanged; browsers download it rather than opening it. */
export async function storeDocument(file: File) {
  const err = validateDocument(file);
  if (err) throw new Error(err);
  const ref = await uploadBlob(file, `docs/${safeName(file.name, "bin")}`, "doc");
  return { name: file.name, ref, size: file.size, type: file.type || "application/octet-stream" };
}

export async function storeUpload(file: File, kind: UploadKind) {
  const err = validateFile(file, kind);
  if (err) throw new Error(err);
  if (kind === "image") {
    const blob = await compressImage(file);
    return uploadBlob(blob, `images/${safeName(file.name, "webp").replace(/\.[^.]+$/, blob.type === "image/gif" ? ".gif" : ".webp")}`, "image");
  }
  return uploadBlob(file, `${kind === "video" ? "videos" : "docs"}/${safeName(file.name, kind === "video" ? "mp4" : "pdf")}`, kind === "video" ? "video" : "doc");
}

/** Passport photo for the public membership form: compressed in the browser and sent with the form. */
export async function photoToDataUrl(file: File): Promise<string> {
  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) throw new Error("Please choose a JPEG, PNG or WEBP photo.");
  const blob = await compressImage(file, 640, 0.8);
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result));
    r.onerror = () => reject(new Error("The photo could not be read."));
    r.readAsDataURL(blob);
  });
}
