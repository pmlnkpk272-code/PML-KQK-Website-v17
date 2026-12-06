/**
 * Centralized data models — the contract between UI and data layer.
 * These map 1:1 to future REST resources / PostgreSQL tables.
 */

/** A media reference: an https URL, a data URL, or `media:<id>` (IndexedDB blob). */
export type MediaRef = string;

export type PublishStatus = "draft" | "published" | "unpublished" | "archived";
export const PUBLISH_STATUSES: PublishStatus[] = ["draft", "published", "unpublished", "archived"];

/** Optional translations: `i18n.ur` mirrors the record's text fields in Urdu. */
export interface Translations {
  ur?: Record<string, unknown>;
}

export interface BaseEntity {
  id: string;
  createdAt: string;
  updatedAt: string;
  i18n?: Translations;
}

export interface Publishable extends BaseEntity {
  status: PublishStatus;
  order: number;
}

/* ── Leadership ─────────────────────────────────────────────────── */
/* ── Party organisation ─────────────────────────────────────────── */
/** Ranks in official order of precedence (most senior first). Applies at every level of the party. */
export type LeaderRank =
  | "president"
  | "senior-vice-president"
  | "vice-president"
  | "secretary-general"
  | "chief-organizer"
  | "additional-secretary"
  | "finance-secretary"
  | "information-secretary"
  | "deputy-information-secretary"
  | "organizing-secretary"
  | "joint-secretary"
  | "advisor"
  | "member";

export const LEADER_RANKS: { value: LeaderRank; label: string; group: string }[] = [
  { value: "president", label: "President", group: "President" },
  { value: "senior-vice-president", label: "Senior Vice President", group: "Senior Vice President" },
  { value: "vice-president", label: "Vice President", group: "Vice Presidents" },
  { value: "secretary-general", label: "Secretary General", group: "Secretary General" },
  { value: "chief-organizer", label: "Chief Organizer", group: "Chief Organizer" },
  { value: "additional-secretary", label: "Additional Secretary", group: "Additional Secretaries" },
  { value: "finance-secretary", label: "Finance Secretary", group: "Finance Secretary" },
  { value: "information-secretary", label: "Information Secretary", group: "Information Secretary" },
  { value: "deputy-information-secretary", label: "Deputy Information Secretary", group: "Deputy Information Secretary" },
  { value: "organizing-secretary", label: "Organizing Secretary", group: "Organizing Secretaries" },
  { value: "joint-secretary", label: "Joint Secretary", group: "Joint Secretaries" },
  { value: "advisor", label: "Coordinator / Advisor", group: "Coordinators & Advisors" },
  { value: "member", label: "Member", group: "Members" },
];

export type OrgLevel = "central" | "provincial" | "divisional" | "district" | "tehsil" | "union-council";
export const ORG_LEVELS: { value: OrgLevel; label: string; unit: string }[] = [
  { value: "central", label: "Central Body", unit: "" },
  { value: "provincial", label: "Provincial Body", unit: "" },
  { value: "divisional", label: "Divisional Body", unit: "Division" },
  { value: "district", label: "District Body", unit: "District" },
  { value: "tehsil", label: "Tehsil Body", unit: "Tehsil" },
  { value: "union-council", label: "Union Council Body", unit: "Union Council" },
];

export type Province = "punjab" | "kp" | "sindh" | "balochistan" | "gb" | "ajk" | "ict";
export const PROVINCES: { value: Province; label: string }[] = [
  { value: "punjab", label: "Punjab" },
  { value: "kp", label: "Khyber Pakhtunkhwa" },
  { value: "sindh", label: "Sindh" },
  { value: "balochistan", label: "Balochistan" },
  { value: "gb", label: "Gilgit-Baltistan" },
  { value: "ajk", label: "Azad Jammu & Kashmir" },
  { value: "ict", label: "Islamabad Capital Territory" },
];

export interface SocialLinks {
  facebook?: string;
  x?: string;
  youtube?: string;
}

export interface Leader extends Publishable {
  name: string;
  designation: string;
  /** Position in the order of precedence. */
  rank: LeaderRank;
  /** Which body: central, provincial, divisional, district, tehsil or union council. */
  level: OrgLevel;
  /** Required for every level below central. */
  province?: Province;
  /** Division / district / tehsil / union council name (levels below provincial). */
  unit?: string;
  /** Wing record id (e.g. "wng-women"); empty = the main party body. */
  wing?: string;
  region?: string;
  bio: string;
  message?: string;
  photo?: MediaRef;
  featured: boolean;
  socials: SocialLinks;
}

/* ── History ────────────────────────────────────────────────────── */
export type HistoryCategory = "foundation" | "founders" | "event" | "leadership" | "achievement" | "milestone" | "development";
export const HISTORY_CATEGORIES: { value: HistoryCategory; label: string }[] = [
  { value: "foundation", label: "Foundation" },
  { value: "founders", label: "Founding Members" },
  { value: "event", label: "Important Event" },
  { value: "leadership", label: "Leadership Change" },
  { value: "achievement", label: "Achievement" },
  { value: "milestone", label: "Major Milestone" },
  { value: "development", label: "Organizational Development" },
];

export interface HistoryEvent extends Publishable {
  date: string; // ISO date or "YYYY"
  title: string;
  description: string;
  category: HistoryCategory;
  image?: MediaRef;
}

/* ── News ───────────────────────────────────────────────────────── */
export type NewsCategory = "news" | "announcement" | "press-release" | "event";
export const NEWS_CATEGORIES: { value: NewsCategory; label: string }[] = [
  { value: "news", label: "Latest News" },
  { value: "announcement", label: "Official Announcements" },
  { value: "press-release", label: "Press Releases" },
  { value: "event", label: "Events" },
];

export interface NewsArticle extends Publishable {
  slug: string;
  title: string;
  description: string; // excerpt
  content: string; // plain text with blank-line paragraphs, "## " headings, "> " quotes
  featuredImage?: MediaRef;
  thumbnail?: MediaRef;
  category: NewsCategory;
  author: string;
  publishedAt: string;
  tags: string[];
  featured: boolean;
}

/* ── Media gallery ──────────────────────────────────────────────── */
export type MediaType = "image" | "video";
export interface MediaItem extends Publishable {
  type: MediaType;
  title: string;
  caption: string;
  category: string;
  album: string;
  src?: MediaRef; // image
  thumbnail?: MediaRef; // video poster
  videoUrl?: string; // YouTube or uploaded video ref
  captionUrdu?: string; // optional Urdu caption (used in the homepage carousel)
  featured: boolean;
  date: string;
}

export const MEDIA_CATEGORIES = ["Events", "Conventions", "Press Conference", "Party Anthems", "National Days", "Heritage", "Videos"];

/* ── Manifesto / policy areas ───────────────────────────────────── */
export interface Policy extends Publishable {
  slug: string;
  title: string;
  summary: string;
  body: string;
  icon: string;
  image?: MediaRef;
  points: string[];
}

/* ── Publications (newsletters, magazines, reports) ─────────────── */
export interface Publication extends Publishable {
  title: string;
  edition: string;
  date: string;
  description: string;
  cover?: MediaRef;
  fileUrl?: string; // external link or uploaded PDF (media:)
}

/* ── Party wings ────────────────────────────────────────────────── */
export interface Wing extends Publishable {
  name: string;
  nameUrdu?: string;
  description: string;
  head?: string;
  icon: string;
  image?: MediaRef;
  contact?: string;
}

/* ── Talent Bank ────────────────────────────────────────────────── */
export const TALENT_FIELDS = ["Information Technology", "Law", "Medicine & Health", "Education", "Engineering", "Finance & Economics", "Agriculture", "Media & Communications", "Business & Trade", "Social Work", "Other"] as const;
export interface TalentEntry extends BaseEntity {
  fullName: string;
  email: string;
  phone: string;
  city: string;
  profession: string;
  field: string;
  experience: string;
  qualification: string;
  profileUrl: string;
  contribution: string;
  status: "new" | "shortlisted" | "contacted" | "archived";
}

/* ── Social CMS ─────────────────────────────────────────────────── */
export type SocialPlatform = "facebook" | "x" | "youtube" | "instagram" | "whatsapp";
export const SOCIAL_PLATFORMS: { value: SocialPlatform; label: string }[] = [
  { value: "facebook", label: "Facebook" },
  { value: "x", label: "X (Twitter)" },
  { value: "youtube", label: "YouTube" },
  { value: "instagram", label: "Instagram" },
  { value: "whatsapp", label: "WhatsApp Channel" },
];
export type SocialPostType = "image" | "video" | "text";

/** A downloadable file attached to a post (PDF, Word, Excel, CSV, ZIP, images…). */
export interface Attachment {
  name: string;
  ref: MediaRef;
  size: number;
  type: string;
}

export interface SocialPost extends Publishable {
  platform: SocialPlatform;
  postType: SocialPostType;
  title: string;
  caption: string;
  description: string;
  image?: MediaRef;
  thumbnail?: MediaRef;
  videoUrl?: string;
  duration?: string;
  externalUrl?: string;
  date: string;
  featured: boolean;
  /** Optional downloadable documents. */
  attachments?: Attachment[];
}

/* ── Website settings ───────────────────────────────────────────── */
export type HomeSectionId =
  | "hero"
  | "banner"
  | "keyrole"
  | "ticker"
  | "quicklinks"
  | "carousel"
  | "policies"
  | "press"
  | "spotlight"
  | "leadership"
  | "about"
  | "vision"
  | "history"
  | "news"
  | "media"
  | "membership"
  | "social";

export interface HomeSection {
  id: HomeSectionId;
  label: string;
  visible: boolean;
}

export interface SiteSettings {
  siteName: string;
  shortName: string;
  slogan: string;
  urduTagline: string;
  logo?: MediaRef;
  favicon?: MediaRef;
  hero: {
    eyebrow: string;
    heading: string;
    highlight: string;
    description: string;
    background: MediaRef;
    ctaPrimary: string;
    ctaSecondary: string;
  };
  colors: { primary: string; secondary: string };
  contact: { phone: string; email: string; address: string; officeHours: string; mapQuery: string; otherPhones?: string[]; otherEmails?: string[]; website?: string };
  social: { facebook: string; x: string; youtube: string; whatsappChannel: string; instagram?: string; facebookName?: string; xHandle?: string; youtubeHandle?: string; instagramHandle?: string; whatsappName?: string; intro?: string };
  footer: { about: string; copyright: string };
  ticker: { label: string; source: "latest" | "featured" };
  banner?: { image: MediaRef; caption: string };
  spotlight: { eyebrow: string; title: string; text: string; image: MediaRef; linkLabel: string; linkHref: string; fit?: "cover" | "contain" };
  homeSections: HomeSection[];
  i18n?: Translations;
  updatedAt: string;
}

/* ── Static page copy (About / Vision) ──────────────────────────── */
export interface Objective {
  title: string;
  text: string;
  icon: string;
}
export interface PageContent {
  about: {
    heading: string;
    intro: string;
    purpose: string;
    identity: string;
    body: string;
    image: MediaRef;
    stats: { label: string; value: string }[];
  };
  vision: {
    vision: string;
    mission: string;
    ideology: string;
    principles: string[];
    values: string[];
    objectives: Objective[];
    image: MediaRef;
  };
  heritage: HistoricLeader[];
  constitution: { intro: string; articles: { title: string; text: string }[]; fileUrl: string };
  manifesto?: { fileUrl: string };
  /** "PML Qayyum — Major Key Role for Pakistan" milestones, pinned on the home page and shown on History. */
  keyRole?: { eyebrow: string; title: string; subtitle: string; items: { year: string; label: string; text: string; icon: string }[] };
  i18n?: Translations;
  updatedAt: string;
}

export interface HistoricLeader {
  name: string;
  title: string;
  /** Optional honorific line shown under the title, e.g. "Leader of the People". */
  tagline?: string;
  years: string;
  text: string;
  photo: MediaRef;
  /** Optional timeline points, "Label: text" — the label is shown in bold. */
  details?: string[];
  /** Optional closing paragraph shown after the timeline. */
  closing?: string;
}

/* ── Membership ─────────────────────────────────────────────────── */
export type ApplicationStatus = "pending" | "approved" | "rejected";
export const MEMBERSHIP_CATEGORIES = ["General Member", "Youth Wing", "Women Wing", "Students Wing", "Labour Wing", "Overseas Member"] as const;

export interface MembershipApplication extends BaseEntity {
  applicationId: string;
  fullName: string;
  guardianName: string;
  dob: string;
  gender: string;
  /** Only a masked CNIC is stored in the browser (e.g. *****-*******-3). */
  cnicMasked: string;
  phone: string;
  email: string;
  province: string;
  district: string;
  city: string;
  address: string;
  education: string;
  occupation: string;
  category: string;
  photo?: MediaRef;
  status: ApplicationStatus;
  notes: string;
  membershipNo?: string;
  reviewedAt?: string;
}

/* ── Contact inbox ──────────────────────────────────────────────── */
export interface ContactMessage extends BaseEntity {
  name: string;
  email: string;
  phone: string;
  subject: string;
  message: string;
  read: boolean;
}

/* ── Activity log ───────────────────────────────────────────────── */
export interface ActivityEntry {
  id: string;
  at: string;
  action: string;
  entity: string;
  label: string;
}

/* ── Admin ──────────────────────────────────────────────────────── */
export type AdminRole = "admin" | "editor" | "content-manager";
export interface AdminProfile {
  username: string;
  displayName: string;
  email: string;
  role: AdminRole;
  /** Two-step verification (authenticator app) is on for this account. */
  twoFactor?: boolean;
  /** The starting password is still in use and must be changed before anything else. */
  mustChangePassword?: boolean;
  theme: "light" | "dark";
  prefs: { compactTables: boolean; landing: string; showActivity: boolean };
}

/* ── Collection registry ────────────────────────────────────────── */
export interface Collections {
  leaders: Leader[];
  history: HistoryEvent[];
  news: NewsArticle[];
  media: MediaItem[];
  social: SocialPost[];
  applications: MembershipApplication[];
  messages: ContactMessage[];
  activity: ActivityEntry[];
  policies: Policy[];
  publications: Publication[];
  wings: Wing[];
  talent: TalentEntry[];
}
export type CollectionName = keyof Collections;

export interface Singletons {
  settings: SiteSettings;
  pages: PageContent;
  profile: AdminProfile;
}
export type SingletonName = keyof Singletons;
