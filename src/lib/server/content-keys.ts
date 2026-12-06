import type { CollectionName } from "@/lib/data/types";

/** Content the admin publishes; only items with status "published" are sent to visitors. */
export const CONTENT_COLLECTIONS = ["leaders", "history", "news", "media", "social", "policies", "publications", "wings"] as const satisfies readonly CollectionName[];
export type ContentCollection = (typeof CONTENT_COLLECTIONS)[number];
/** Submissions from the public; personal data is encrypted and only the admin can read it. */
export const PRIVATE_COLLECTIONS = ["applications", "messages", "talent"] as const satisfies readonly CollectionName[];
export type PrivateCollection = (typeof PRIVATE_COLLECTIONS)[number];

export const isContentCollection = (k: string): k is ContentCollection => (CONTENT_COLLECTIONS as readonly string[]).includes(k);
export const isPrivateCollection = (k: string): k is PrivateCollection => (PRIVATE_COLLECTIONS as readonly string[]).includes(k);
