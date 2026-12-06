import type {
  ContactMessage,
  HistoryEvent,
  Leader,
  MediaItem,
  MembershipApplication,
  NewsArticle,
  SocialPost,
  Policy,
  Publication,
  Wing,
  TalentEntry,
} from "./types";
import { isSafeUrl } from "@/lib/utils";
import { isUploadedFile } from "@/lib/storage/media";

export type FieldErrors = Record<string, string>;

const req = (errs: FieldErrors, field: string, v: unknown, label: string, min = 1) => {
  if (typeof v !== "string" || v.trim().length < min) errs[field] = `${label} is required${min > 1 ? ` (min ${min} characters)` : ""}.`;
};
const url = (errs: FieldErrors, field: string, v?: string) => {
  if (v && v.trim() && !isSafeUrl(v)) errs[field] = "Enter a valid link starting with https://";
};

export const validators = {
  leaders(l: Partial<Leader>): FieldErrors {
    const e: FieldErrors = {};
    req(e, "name", l.name, "Full name", 2);
    req(e, "designation", l.designation, "Designation", 2);
    url(e, "socials.facebook", l.socials?.facebook);
    url(e, "socials.x", l.socials?.x);
    url(e, "socials.youtube", l.socials?.youtube);
    return e;
  },
  history(h: Partial<HistoryEvent>): FieldErrors {
    const e: FieldErrors = {};
    req(e, "title", h.title, "Title", 3);
    req(e, "date", h.date, "Date / period");
    req(e, "description", h.description, "Description", 10);
    return e;
  },
  news(n: Partial<NewsArticle>): FieldErrors {
    const e: FieldErrors = {};
    req(e, "title", n.title, "Title", 5);
    req(e, "slug", n.slug, "Slug", 3);
    if (n.slug && !/^[a-z0-9-]+$/.test(n.slug)) e.slug = "Use lowercase letters, numbers and hyphens only.";
    req(e, "description", n.description, "Description", 10);
    req(e, "content", n.content, "Content", 20);
    req(e, "author", n.author, "Author");
    req(e, "publishedAt", n.publishedAt, "Publication date");
    return e;
  },
  media(m: Partial<MediaItem>): FieldErrors {
    const e: FieldErrors = {};
    req(e, "title", m.title, "Title", 2);
    if (m.type === "image" && !m.src) e.src = "Upload an image or paste an image URL.";
    if (m.type === "video" && !m.thumbnail) e.thumbnail = "Add a video thumbnail.";
    if (m.type === "video" && m.videoUrl && !isUploadedFile(m.videoUrl)) url(e, "videoUrl", m.videoUrl);
    return e;
  },
  social(s: Partial<SocialPost>): FieldErrors {
    const e: FieldErrors = {};
    req(e, "title", s.title, "Title", 2);
    req(e, "caption", s.caption, "Caption", 2);
    if (s.postType === "image" && !s.image) e.image = "Image posts need an image.";
    if (s.postType === "video" && !s.thumbnail) e.thumbnail = "Video posts need a thumbnail.";
    url(e, "externalUrl", s.externalUrl);
    if (s.videoUrl && !isUploadedFile(s.videoUrl)) url(e, "videoUrl", s.videoUrl);
    return e;
  },
  applications(a: Partial<MembershipApplication>): FieldErrors {
    const e: FieldErrors = {};
    req(e, "fullName", a.fullName, "Full name", 3);
    req(e, "applicationId", a.applicationId, "Application ID");
    return e;
  },
  messages(m: Partial<ContactMessage>): FieldErrors {
    const e: FieldErrors = {};
    req(e, "name", m.name, "Name", 2);
    req(e, "message", m.message, "Message", 10);
    if (!m.email || !/^\S+@\S+\.\S+$/.test(m.email)) e.email = "Enter a valid email address.";
    return e;
  },
  activity(): FieldErrors {
    return {};
  },
  policies(x: Partial<Policy>): FieldErrors {
    const e: FieldErrors = {};
    req(e, "title", x.title, "Title", 3);
    req(e, "slug", x.slug, "Slug", 3);
    if (x.slug && !/^[a-z0-9-]+$/.test(x.slug)) e.slug = "Use lowercase letters, numbers and hyphens only.";
    req(e, "summary", x.summary, "Summary", 10);
    return e;
  },
  publications(x: Partial<Publication>): FieldErrors {
    const e: FieldErrors = {};
    req(e, "title", x.title, "Title", 3);
    req(e, "edition", x.edition, "Edition");
    if (x.fileUrl && !isUploadedFile(x.fileUrl)) url(e, "fileUrl", x.fileUrl);
    return e;
  },
  wings(x: Partial<Wing>): FieldErrors {
    const e: FieldErrors = {};
    req(e, "name", x.name, "Wing name", 3);
    req(e, "description", x.description, "Description", 10);
    return e;
  },
  talent(x: Partial<TalentEntry>): FieldErrors {
    const e: FieldErrors = {};
    req(e, "fullName", x.fullName, "Full name", 3);
    if (!x.email || !EMAIL_RE.test(x.email)) e.email = "Enter a valid email address.";
    if (!x.phone || !PHONE_RE.test(x.phone.replace(/\s/g, ""))) e.phone = "Enter a valid mobile number, e.g. 0300-1234567.";
    req(e, "city", x.city, "City", 2);
    req(e, "profession", x.profession, "Profession", 2);
    req(e, "field", x.field, "Field of expertise");
    req(e, "contribution", x.contribution, "How you would like to contribute", 15);
    if (x.profileUrl) url(e, "profileUrl", x.profileUrl);
    return e;
  },
};

/* ── Membership form validation (public) ────────────────────────── */
export const CNIC_RE = /^\d{5}-\d{7}-\d$/;
export const PHONE_RE = /^(\+92|0)3\d{2}-?\d{7}$/;
export const EMAIL_RE = /^\S+@\S+\.\S+$/;

export function formatCnic(raw: string) {
  const d = raw.replace(/\D/g, "").slice(0, 13);
  if (d.length <= 5) return d;
  if (d.length <= 12) return `${d.slice(0, 5)}-${d.slice(5)}`;
  return `${d.slice(0, 5)}-${d.slice(5, 12)}-${d.slice(12)}`;
}
export const maskCnic = (cnic: string) => `*****-*******-${cnic.slice(-1)}`;

export function ageFrom(dob: string) {
  const d = new Date(dob);
  if (Number.isNaN(d.getTime())) return -1;
  const now = new Date();
  let age = now.getFullYear() - d.getFullYear();
  const m = now.getMonth() - d.getMonth();
  if (m < 0 || (m === 0 && now.getDate() < d.getDate())) age--;
  return age;
}
