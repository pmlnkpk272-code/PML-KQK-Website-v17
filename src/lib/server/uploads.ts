import "server-only";
import { DOC_EXTENSIONS } from "@/lib/storage/media";

export const hasBlobStore = () => !!(process.env.BLOB_READ_WRITE_TOKEN || process.env.BLOB_STORE_ID);
/** Without a Blob store, files are kept in the database in chunks of this size (under Vercel's 4.5 MB request limit). */
export const CHUNK_SIZE = 2 * 1024 * 1024;

export const UPLOAD_RULES = {
  image: { path: /^images\/[\w.-]{1,90}\.(webp|gif)$/, types: ["image/webp", "image/gif", "image/jpeg", "image/png"], maxMb: 8 },
  video: { path: /^videos\/[\w.-]{1,90}\.(mp4|webm)$/, types: ["video/mp4", "video/webm"], maxMb: 60 },
  doc: { path: new RegExp(`^docs\\/[\\w.-]{1,90}\\.(${DOC_EXTENSIONS.join("|")})$`), types: ["application/octet-stream"], maxMb: 25 },
} as const;
export type UploadKindServer = keyof typeof UPLOAD_RULES;
export const isUploadKind = (k: unknown): k is UploadKindServer => k === "image" || k === "video" || k === "doc";

/** Checks the real bytes of an image so a renamed file can't pass as a picture. */
export function sniffImage(b: Uint8Array) {
  const s = (a: number, z: number) => Buffer.from(b.subarray(a, z)).toString("latin1");
  if (b[0] === 0xff && b[1] === 0xd8) return "image/jpeg";
  if (s(1, 4) === "PNG") return "image/png";
  if (s(0, 4) === "RIFF" && s(8, 12) === "WEBP") return "image/webp";
  if (s(0, 4) === "GIF8") return "image/gif";
  return null;
}
