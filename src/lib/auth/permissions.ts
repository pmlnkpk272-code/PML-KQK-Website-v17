/**
 * Role-based permission map, prepared for future server-side enforcement.
 * The site currently has one administrator account (role "admin"); this matrix is ready for editor accounts.
 */
import type { AdminRole } from "@/lib/data/types";

export type Permission =
  | "dashboard.view"
  | "website.manage"
  | "homepage.manage"
  | "pages.manage"
  | "leaders.manage"
  | "history.manage"
  | "news.manage"
  | "news.publish"
  | "media.manage"
  | "social.manage"
  | "social.publish"
  | "members.view"
  | "members.review"
  | "members.export"
  | "messages.view"
  | "settings.manage";

export const ROLE_LABELS: Record<AdminRole, string> = {
  admin: "Administrator",
  editor: "Editor",
  "content-manager": "Content Manager",
};

export const ROLE_PERMISSIONS: Record<AdminRole, Permission[]> = {
  admin: [
    "dashboard.view", "website.manage", "homepage.manage", "pages.manage", "leaders.manage", "history.manage",
    "news.manage", "news.publish", "media.manage", "social.manage", "social.publish", "members.view",
    "members.review", "members.export", "messages.view", "settings.manage",
  ],
  editor: [
    "dashboard.view", "pages.manage", "leaders.manage", "history.manage", "news.manage", "news.publish",
    "media.manage", "social.manage", "social.publish", "messages.view",
  ],
  "content-manager": ["dashboard.view", "news.manage", "media.manage", "social.manage"],
};

export const can = (role: AdminRole, p: Permission) => ROLE_PERMISSIONS[role].includes(p);
