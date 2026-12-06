"use client";

import { isUploadedFile } from "@/lib/storage/media";

import { Star } from "lucide-react";
import type { HistoryEvent, Leader, MediaItem, NewsArticle, SocialPost } from "@/lib/data/types";
import { HISTORY_CATEGORIES, LEADER_RANKS, ORG_LEVELS, PROVINCES, NEWS_CATEGORIES, SOCIAL_PLATFORMS, MEDIA_CATEGORIES } from "@/lib/data/types";
import { CollectionManager, RowDate, type ManagerConfig } from "./collection-manager";
import { Notice, StringListEditor } from "./ui";
import { SelectField, TextArea, TextField, Toggle, Pill } from "@/components/ui/primitives";
import { MediaImg, MediaInput, Portrait, VideoPlayer } from "@/components/ui/media";
import { LeaderCard, NewsCard, MediaTile, ArticleBody, categoryLabel } from "@/components/site/blocks";
import { SocialPostPreview } from "@/components/site/social";
import { PLATFORM_META } from "@/components/icons/brand";
import { formatDate, slugify } from "@/lib/utils";
import { useCollection } from "@/lib/data/hooks";
import { AttachmentsInput } from "@/components/ui/attachments";
import { levelLabel, provinceLabel, rankLabel } from "@/lib/data/org";

const today = () => new Date().toISOString().slice(0, 10);
const Grid = ({ children }: { children: React.ReactNode }) => <div className="grid gap-4 sm:grid-cols-2">{children}</div>;
const FeaturedToggle = ({ value, onChange, text }: { value: boolean; onChange: (v: boolean) => void; text: string }) => (
  <div className="flex items-center justify-between gap-4 rounded-md border border-line bg-cream px-4 py-3">
    <div>
      <p className="font-sans text-sm font-semibold text-deep">Featured</p>
      <p className="font-sans text-xs text-ink-soft">{text}</p>
    </div>
    <Toggle checked={value} onChange={onChange} label="Featured" />
  </div>
);

function WingSelect({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const wings = useCollection("wings");
  return <SelectField label="Main body or wing" options={[{ value: "", label: "Main party body" }, ...wings.map((w) => ({ value: w.id, label: w.name }))]} value={value} onChange={(e) => onChange(e.target.value)} hint="Choose a wing for wing office-bearers." />;
}
function WingPill({ id }: { id: string }) {
  const w = useCollection("wings").find((x) => x.id === id);
  return w ? <Pill>{w.name}</Pill> : null;
}

/* ═══ LEADERS ═══════════════════════════════════════════════════ */
const leaderConfig: ManagerConfig<"leaders"> = {
  collection: "leaders",
  translatable: [{ path: "name", label: "Full name" }, { path: "designation", label: "Designation" }, { path: "region", label: "Region / district" }, { path: "message", label: "Short message / quote", multiline: true }, { path: "bio", label: "Biography", multiline: true }],
  title: "Leadership",
  singular: "Leader",
  description: "One profile per leader. Changing a photo or name here updates the homepage, leadership page and every other place that leader appears.",
  hasFeatured: true,
  row: (l: Leader) => ({
    thumb: <Portrait src={l.photo} name={l.name} className="h-full w-full" monogramClass="!text-base" />,
    primary: l.name,
    secondary: `${l.designation}${l.unit ? ` · ${l.unit}` : ""}${l.province ? ` · ${provinceLabel(l.province)}` : ""}`,
    meta: <><Pill>{levelLabel(l.level)}</Pill><Pill>{rankLabel(l.rank)}</Pill>{l.wing && <WingPill id={l.wing} />}{l.featured && <span className="inline-flex items-center gap-1 text-gold"><Star size={11} fill="currentColor" /> Homepage</span>}</>,
  }),
  searchText: (l) => `${l.name} ${l.designation} ${l.unit ?? ""} ${provinceLabel(l.province)}`,
  filter: { label: "Bodies", options: ORG_LEVELS, get: (l) => l.level },
  createDefault: () => ({ name: "", designation: "", rank: "member", level: "central", province: undefined, unit: "", wing: "", region: "", bio: "", message: "", photo: "", featured: false, socials: {}, status: "draft", order: 0 }),
  Form: ({ draft: l, patch, errors }) => (
    <div className="space-y-4">
      <Grid>
        <TextField label="Full name" required value={l.name} onChange={(e) => patch({ name: e.target.value })} error={errors.name} />
        <TextField label="Designation" required value={l.designation} onChange={(e) => patch({ designation: e.target.value })} error={errors.designation} placeholder="e.g. Vice President" />
        <SelectField label="Rank (order of precedence)" options={LEADER_RANKS} value={l.rank} onChange={(e) => patch({ rank: e.target.value as Leader["rank"] })} hint="Profiles are listed by rank: President first, Joint Secretaries last." />
        <SelectField label="Body / level" options={ORG_LEVELS} value={l.level} onChange={(e) => { const level = e.target.value as Leader["level"]; patch(level === "central" ? { level, province: undefined, unit: "" } : { level, province: l.province ?? "punjab" }); }} />
        {l.level !== "central" && <SelectField label="Province / region" options={PROVINCES} value={l.province ?? "punjab"} onChange={(e) => patch({ province: e.target.value as Leader["province"] })} />}
        {ORG_LEVELS.find((x) => x.value === l.level)?.unit && (
          <TextField label={`${ORG_LEVELS.find((x) => x.value === l.level)!.unit} name`} value={l.unit ?? ""} onChange={(e) => patch({ unit: e.target.value })} placeholder="e.g. Rawalpindi" />
        )}
        <WingSelect value={l.wing ?? ""} onChange={(wing) => patch({ wing })} />
      </Grid>
      <MediaInput label="Professional portrait" value={l.photo} onChange={(v) => patch({ photo: v })} aspect="aspect-[3/4] max-w-[220px]" hint="Portrait orientation (3:4) works best." />
      <TextArea label="Short message / quote" rows={2} value={l.message ?? ""} onChange={(e) => patch({ message: e.target.value })} hint="Shown on the homepage for the President." />
      <TextArea label="Biography" rows={6} value={l.bio} onChange={(e) => patch({ bio: e.target.value })} />
      <Grid>
        <TextField label="Facebook URL" value={l.socials.facebook ?? ""} onChange={(e) => patch({ socials: { ...l.socials, facebook: e.target.value } })} error={errors["socials.facebook"]} placeholder="https://facebook.com/…" />
        <TextField label="X URL" value={l.socials.x ?? ""} onChange={(e) => patch({ socials: { ...l.socials, x: e.target.value } })} error={errors["socials.x"]} placeholder="https://x.com/…" />
        <TextField label="YouTube URL" value={l.socials.youtube ?? ""} onChange={(e) => patch({ socials: { ...l.socials, youtube: e.target.value } })} error={errors["socials.youtube"]} placeholder="https://youtube.com/…" />
      </Grid>
      <FeaturedToggle value={l.featured} onChange={(v) => patch({ featured: v })} text="Show this leader in the homepage leadership section." />
    </div>
  ),
  Preview: ({ draft }) => (
    <div className="space-y-5">
      <div className="mx-auto max-w-[260px]"><LeaderCard leader={{ ...draft, name: draft.name || "Leader name", designation: draft.designation || "Designation" }} /></div>
      <div className="rounded-md bg-white p-5">
        <p className="eyebrow">{draft.designation || "Designation"}</p>
        <p className="mt-1 font-display text-2xl text-deep">{draft.name || "Leader name"}</p>
        {draft.message && <p className="mt-3 border-l-2 border-gold pl-3 font-serif italic text-mid">“{draft.message}”</p>}
        <p className="mt-3 whitespace-pre-line font-serif text-ink-mid">{draft.bio || "Biography will appear here."}</p>
      </div>
    </div>
  ),
  publicHref: () => "/leadership",
};
export const LeadersAdmin = () => <CollectionManager {...leaderConfig} />;

/* ═══ HISTORY ═══════════════════════════════════════════════════ */
const historyConfig: ManagerConfig<"history"> = {
  collection: "history",
  translatable: [{ path: "date", label: "Date or period" }, { path: "title", label: "Title" }, { path: "description", label: "Description", multiline: true }],
  title: "History & Timeline",
  singular: "Milestone",
  description: "Milestones appear on the History page in this order, and the first four appear on the homepage.",
  row: (h: HistoryEvent) => ({
    thumb: h.image ? <MediaImg src={h.image} alt="" className="h-full w-full object-cover" /> : undefined,
    primary: h.title,
    secondary: `${formatDate(h.date)} · ${HISTORY_CATEGORIES.find((c) => c.value === h.category)?.label}`,
  }),
  searchText: (h) => `${h.title} ${h.description} ${h.date}`,
  filter: { label: "Categories", options: HISTORY_CATEGORIES, get: (h) => h.category },
  createDefault: () => ({ title: "", date: today(), description: "", category: "milestone", image: "", status: "draft", order: 0 }),
  Form: ({ draft: h, patch, errors }) => (
    <div className="space-y-4">
      <TextField label="Title" required value={h.title} onChange={(e) => patch({ title: e.target.value })} error={errors.title} />
      <Grid>
        <TextField label="Date or period" required value={h.date} onChange={(e) => patch({ date: e.target.value })} error={errors.date} hint="Use a date (2026-03-23), a year (1985) or a label (Founding Era)." />
        <SelectField label="Category" options={HISTORY_CATEGORIES} value={h.category} onChange={(e) => patch({ category: e.target.value as HistoryEvent["category"] })} />
      </Grid>
      <TextArea label="Description" required rows={6} value={h.description} onChange={(e) => patch({ description: e.target.value })} error={errors.description} />
      <MediaInput label="Photograph" value={h.image} onChange={(v) => patch({ image: v })} />
    </div>
  ),
  Preview: ({ draft: e }) => (
    <article className="overflow-hidden rounded-md border border-line/70 bg-white shadow">
      {e.image && <MediaImg src={e.image} alt="" className="aspect-[16/8] w-full object-cover" />}
      <div className="p-6">
        <span className="font-display text-2xl font-bold text-gold">{formatDate(e.date) || "Date"}</span>
        <h3 className="mt-2 font-display text-2xl font-bold text-deep">{e.title || "Milestone title"}</h3>
        <p className="mt-2 font-serif text-lg text-ink-mid">{e.description || "Description"}</p>
      </div>
    </article>
  ),
  publicHref: () => "/history",
};
export const HistoryAdmin = () => <CollectionManager {...historyConfig} />;

/* ═══ NEWS ══════════════════════════════════════════════════════ */
const newsConfig: ManagerConfig<"news"> = {
  collection: "news",
  translatable: [{ path: "title", label: "Title" }, { path: "author", label: "Author" }, { path: "description", label: "Description (excerpt)", multiline: true }, { path: "content", label: "Content", multiline: true }, { path: "tags", label: "Tags", list: true }],
  title: "News & Announcements",
  singular: "Article",
  description: "Published articles appear instantly on the News page and in the homepage Latest News section. Drafts stay private.",
  hasFeatured: true,
  row: (n: NewsArticle) => ({
    thumb: <MediaImg src={n.thumbnail || n.featuredImage} alt="" className="h-full w-full object-cover" />,
    primary: n.title,
    secondary: `${n.author} · ${formatDate(n.publishedAt)}`,
    meta: <><Pill>{categoryLabel(n.category)}</Pill>{n.tags.slice(0, 3).map((t) => <span key={t}>#{t}</span>)}</>,
  }),
  searchText: (n) => `${n.title} ${n.description} ${n.author} ${n.tags.join(" ")}`,
  filter: { label: "Categories", options: NEWS_CATEGORIES, get: (n) => n.category },
  createDefault: () => ({ slug: "", title: "", description: "", content: "", featuredImage: "", thumbnail: "", category: "news", author: "Media Cell", publishedAt: today(), tags: [], featured: false, status: "draft", order: 0 }),
  normalize: (n) => ({ ...n, slug: n.slug || slugify(n.title), tags: n.tags.map((t) => t.trim()).filter(Boolean) }),
  Form: ({ draft: n, patch, errors, isNew }) => (
    <div className="space-y-4">
      <TextField label="Title" required value={n.title} onChange={(e) => patch({ title: e.target.value, ...(isNew ? { slug: slugify(e.target.value) } : {}) })} error={errors.title} />
      <Grid>
        <TextField label="URL slug" required value={n.slug} onChange={(e) => patch({ slug: slugify(e.target.value) })} error={errors.slug} hint={`/news/${n.slug || "…"}`} />
        <SelectField label="Category" options={NEWS_CATEGORIES} value={n.category} onChange={(e) => patch({ category: e.target.value as NewsArticle["category"] })} />
        <TextField label="Author" required value={n.author} onChange={(e) => patch({ author: e.target.value })} error={errors.author} />
        <TextField label="Publication date" type="date" required value={n.publishedAt} onChange={(e) => patch({ publishedAt: e.target.value })} error={errors.publishedAt} />
      </Grid>
      <TextArea label="Description (excerpt)" required rows={2} value={n.description} onChange={(e) => patch({ description: e.target.value })} error={errors.description} maxLength={300} />
      <TextArea label="Content" required rows={12} value={n.content} onChange={(e) => patch({ content: e.target.value })} error={errors.content} hint='Separate paragraphs with a blank line. Start a line with "## " for a heading, "> " for a quote, "- " for bullet points.' />
      <Grid>
        <MediaInput label="Featured image" value={n.featuredImage} onChange={(v) => patch({ featuredImage: v, ...(n.thumbnail ? {} : { thumbnail: v }) })} />
        <MediaInput label="Thumbnail" value={n.thumbnail} onChange={(v) => patch({ thumbnail: v })} hint="Used in cards and lists." />
      </Grid>
      <StringListEditor label="Tags" items={n.tags} onChange={(tags) => patch({ tags })} placeholder="e.g. membership" />
      <FeaturedToggle value={n.featured} onChange={(v) => patch({ featured: v })} text="Feature at the top of the News page and homepage." />
    </div>
  ),
  Preview: ({ draft }) => {
    const n = { ...draft, title: draft.title || "Article title", description: draft.description || "Article description" };
    return (
      <div className="space-y-5">
        <div className="max-w-sm"><NewsCard article={n} disableLink /></div>
        <div className="rounded-md bg-white p-6">
          <p className="eyebrow">{categoryLabel(n.category)} · {formatDate(n.publishedAt)}</p>
          <h2 className="mt-2 font-display text-3xl font-bold text-deep">{n.title}</h2>
          {n.featuredImage && <MediaImg src={n.featuredImage} alt="" className="mt-4 aspect-[16/8] w-full rounded object-cover" />}
          <div className="mt-5"><ArticleBody content={n.content || "Content will appear here."} /></div>
        </div>
      </div>
    );
  },
  publicHref: (n) => `/news/${n.slug}`,
};
export const NewsAdmin = () => <CollectionManager {...newsConfig} />;

/* ═══ MEDIA ═════════════════════════════════════════════════════ */
const mediaConfig: ManagerConfig<"media"> = {
  collection: "media",
  translatable: [{ path: "title", label: "Title" }, { path: "caption", label: "Caption", multiline: true }, { path: "album", label: "Album / gallery" }],
  title: "Media Gallery",
  singular: "Media item",
  description: "Photos and videos for the Media Gallery. Featured items appear in the homepage Media Highlights.",
  hasFeatured: true,
  row: (m: MediaItem) => ({
    thumb: <MediaImg src={m.type === "image" ? m.src : m.thumbnail} alt="" className="h-full w-full object-cover" />,
    primary: m.title,
    secondary: `${m.type === "image" ? "Photo" : "Video"} · ${m.category} · ${m.album}`,
    meta: <RowDate iso={m.date} />,
  }),
  searchText: (m) => `${m.title} ${m.caption} ${m.category} ${m.album}`,
  filter: { label: "Types", options: [{ value: "image", label: "Photos" }, { value: "video", label: "Videos" }], get: (m) => m.type },
  createDefault: () => ({ type: "image", title: "", caption: "", category: "Events", album: "General", src: "", thumbnail: "", videoUrl: "", featured: false, date: today(), status: "draft", order: 0 }),
  Form: ({ draft: m, patch, errors }) => (
    <div className="space-y-4">
      <Grid>
        <SelectField label="Media type" options={[{ value: "image", label: "Photo" }, { value: "video", label: "Video" }]} value={m.type} onChange={(e) => patch({ type: e.target.value as MediaItem["type"] })} />
        <TextField label="Date" type="date" value={m.date} onChange={(e) => patch({ date: e.target.value })} />
      </Grid>
      <TextField label="Title" required value={m.title} onChange={(e) => patch({ title: e.target.value })} error={errors.title} />
      <TextArea label="Caption" rows={2} value={m.caption} onChange={(e) => patch({ caption: e.target.value })} />
      <Grid>
        <TextField label="Category" value={m.category} onChange={(e) => patch({ category: e.target.value })} list="media-cats" />
        <TextField label="Album / gallery" value={m.album} onChange={(e) => patch({ album: e.target.value })} />
      </Grid>
      <datalist id="media-cats">{MEDIA_CATEGORIES.map((c) => <option key={c} value={c} />)}</datalist>
      <TextField label="Urdu caption (homepage carousel)" dir="rtl" value={m.captionUrdu ?? ""} onChange={(e) => patch({ captionUrdu: e.target.value })} hint="Featured photos with a caption appear in the homepage carousel." />
      {m.type === "image" ? (
        <MediaInput label="Image" value={m.src} onChange={(v) => patch({ src: v })} error={errors.src} />
      ) : (
        <>
          <MediaInput label="Video thumbnail" value={m.thumbnail} onChange={(v) => patch({ thumbnail: v })} error={errors.thumbnail} />
          <TextField label="YouTube / video URL" value={isUploadedFile(m.videoUrl) ? "" : m.videoUrl ?? ""} onChange={(e) => patch({ videoUrl: e.target.value })} error={errors.videoUrl} placeholder="https://www.youtube.com/watch?v=…" />
          <MediaInput label="…or upload a video file" kind="video" value={isUploadedFile(m.videoUrl) ? m.videoUrl : ""} onChange={(v) => patch({ videoUrl: v })} aspect="h-28" hint="MP4/WebM, max 60 MB." />
        </>
      )}
      <FeaturedToggle value={m.featured} onChange={(v) => patch({ featured: v })} text="Show in homepage Media Highlights." />
    </div>
  ),
  Preview: ({ draft }) => (
    <div className="space-y-5">
      <div className="aspect-[4/3] max-w-md"><MediaTile item={{ ...draft, title: draft.title || "Title" }} onOpen={() => {}} className="h-full" /></div>
      {draft.type === "video" && <VideoPlayer url={draft.videoUrl} poster={draft.thumbnail} title={draft.title} />}
    </div>
  ),
  publicHref: () => "/media",
};
export const MediaAdmin = () => <CollectionManager {...mediaConfig} />;

/* ═══ SOCIAL ════════════════════════════════════════════════════ */
const socialConfig: ManagerConfig<"social"> = {
  collection: "social",
  translatable: [{ path: "title", label: "Title" }, { path: "caption", label: "Caption", multiline: true }, { path: "description", label: "Description", multiline: true }],
  title: "Social Media CMS",
  singular: "Social post",
  description: "Create image, video and text posts for Facebook, X, YouTube and WhatsApp. Publishing updates the website's Social Media page.",
  hasFeatured: true,
  row: (p: SocialPost) => {
    const m = PLATFORM_META[p.platform];
    return {
      thumb: p.image || p.thumbnail ? <MediaImg src={p.image || p.thumbnail} alt="" className="h-full w-full object-cover" /> : <span className="grid h-full w-full place-items-center text-white" style={{ background: m.color }}><m.Icon size={22} /></span>,
      primary: p.title,
      secondary: p.caption,
      meta: <><span className="inline-flex items-center gap-1 font-semibold" style={{ color: m.color }}><m.Icon size={11} /> {m.label}</span><Pill>{p.postType}</Pill>{!!p.attachments?.length && <Pill>{p.attachments.length} file{p.attachments.length > 1 ? "s" : ""}</Pill>}<RowDate iso={p.date} /></>,
    };
  },
  searchText: (p) => `${p.title} ${p.caption} ${p.description}`,
  filter: { label: "Platforms", options: SOCIAL_PLATFORMS, get: (p) => p.platform },
  createDefault: () => ({ platform: "facebook", postType: "image", title: "", caption: "", description: "", image: "", thumbnail: "", videoUrl: "", duration: "", externalUrl: "", attachments: [], date: today(), featured: false, status: "draft", order: 0 }),
  Form: ({ draft: p, patch, errors }) => (
    <div className="space-y-5">
      <div>
        <span className="label">1 · Platform</span>
        <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
          {SOCIAL_PLATFORMS.map((pl) => {
            const m = PLATFORM_META[pl.value];
            const on = p.platform === pl.value;
            return (
              <button key={pl.value} type="button" onClick={() => patch({ platform: pl.value, ...(pl.value === "youtube" ? { postType: "video" } : {}) })} className="flex items-center gap-2 rounded-md border-2 px-3 py-2.5 font-sans text-xs font-semibold" style={{ borderColor: on ? m.color : "var(--line)", background: on ? `${m.color}12` : "white" }} aria-pressed={on}>
                <m.Icon size={16} /> {m.label}
              </button>
            );
          })}
        </div>
      </div>
      <div>
        <span className="label">2 · Post type</span>
        <div className="mt-2 flex gap-2">
          {(["image", "video", "text"] as const).map((t) => (
            <button key={t} type="button" aria-pressed={p.postType === t} onClick={() => patch({ postType: t })} className={`rounded-full border px-4 py-1.5 font-sans text-xs font-semibold capitalize ${p.postType === t ? "border-deep bg-deep text-gold-light" : "border-line bg-white"}`}>{t} post</button>
          ))}
        </div>
      </div>
      <TextField label="3 · Title" required value={p.title} onChange={(e) => patch({ title: e.target.value })} error={errors.title} />
      <TextArea label="4 · Caption" required rows={3} value={p.caption} onChange={(e) => patch({ caption: e.target.value })} error={errors.caption} hint={p.platform === "x" ? `${p.caption.length}/280 characters` : undefined} maxLength={p.platform === "x" ? 280 : 2200} />
      <TextArea label="5 · Description" rows={2} value={p.description} onChange={(e) => patch({ description: e.target.value })} />
      {p.postType === "image" && <MediaInput label="6 · Image" value={p.image} onChange={(v) => patch({ image: v })} error={errors.image} aspect={p.platform === "facebook" ? "aspect-[4/3]" : "aspect-video"} />}
      {p.postType === "text" && <MediaInput label="6 · Thumbnail (optional)" value={p.thumbnail} onChange={(v) => patch({ thumbnail: v })} hint="Shown with the post. Leave empty for a text-only post." />}
      {p.postType === "video" && (
        <>
          <MediaInput label="6 · Video thumbnail" value={p.thumbnail} onChange={(v) => patch({ thumbnail: v })} error={errors.thumbnail} />
          <Grid>
            <TextField label="Video URL (YouTube)" value={isUploadedFile(p.videoUrl) ? "" : p.videoUrl ?? ""} onChange={(e) => patch({ videoUrl: e.target.value })} error={errors.videoUrl} placeholder="https://youtu.be/…" />
            <TextField label="Duration" value={p.duration ?? ""} onChange={(e) => patch({ duration: e.target.value })} placeholder="e.g. 4:12" />
          </Grid>
          <MediaInput label="…or upload a video" kind="video" value={isUploadedFile(p.videoUrl) ? p.videoUrl : ""} onChange={(v) => patch({ videoUrl: v })} aspect="h-24" />
        </>
      )}
      <AttachmentsInput label="7 · Documents (optional)" value={p.attachments} onChange={(attachments) => patch({ attachments })} />
      <Grid>
        <TextField label="External post link" value={p.externalUrl ?? ""} onChange={(e) => patch({ externalUrl: e.target.value })} error={errors.externalUrl} placeholder="https://…" hint="Link to the original post on the platform." />
        <TextField label="Post date" type="date" value={p.date} onChange={(e) => patch({ date: e.target.value })} />
      </Grid>
      <FeaturedToggle value={p.featured} onChange={(v) => patch({ featured: v })} text="Highlight in Featured updates." />
      <Notice>Publishing updates this website only. Posting directly to Facebook, X or YouTube requires the official platform APIs and account authorization (planned for the backend phase).</Notice>
    </div>
  ),
  Preview: ({ draft }) => (
    <div className="mx-auto max-w-md">
      <p className="mb-2 font-sans text-xs font-semibold" style={{ color: PLATFORM_META[draft.platform].color }}>{PLATFORM_META[draft.platform].label} layout</p>
      <SocialPostPreview post={{ ...draft, title: draft.title || "Post title", caption: draft.caption || "Your caption will appear here." }} />
    </div>
  ),
  publicHref: () => "/social",
};
export const SocialAdmin = () => <CollectionManager {...socialConfig} />;
