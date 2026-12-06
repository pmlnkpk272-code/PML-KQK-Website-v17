"use client";

import { t } from "@/lib/i18n";
import { useState } from "react";
import { ExternalLink, Heart, MessageCircle, Repeat2, Share2, ThumbsUp, Play, BadgeCheck, BarChart2 } from "lucide-react";
import type { SiteSettings, SocialPlatform, SocialPost } from "@/lib/data/types";
import { MediaImg, VideoPlayer } from "@/components/ui/media";
import { Modal } from "@/components/ui/feedback";
import { PLATFORM_META } from "@/components/icons/brand";
import { useSettingsL } from "@/lib/data/hooks";
import { formatDate, isSafeUrl } from "@/lib/utils";
import { AttachmentList } from "@/components/ui/attachments";

/* ── One list of the party's accounts, used by the header, footer, home page and Social page ── */
export const SOCIAL_ORDER: SocialPlatform[] = ["facebook", "x", "youtube", "instagram", "whatsapp"];
export function socialUrl(s: SiteSettings, p: SocialPlatform): string {
  const m: Record<SocialPlatform, string | undefined> = { facebook: s.social.facebook, x: s.social.x, youtube: s.social.youtube, instagram: s.social.instagram, whatsapp: s.social.whatsappChannel };
  return m[p] ?? "";
}
export function socialHandle(s: SiteSettings, p: SocialPlatform): string | undefined {
  const m: Record<SocialPlatform, string | undefined> = { facebook: s.social.facebookName, x: s.social.xHandle, youtube: s.social.youtubeHandle, instagram: s.social.instagramHandle, whatsapp: s.social.whatsappName };
  return m[p] || undefined;
}
/** Accounts that have a valid link, in display order. */
export function useSocialAccounts() {
  const s = useSettingsL();
  return SOCIAL_ORDER.map((p) => ({ p, url: socialUrl(s, p), handle: socialHandle(s, p) })).filter((a) => isSafeUrl(a.url));
}

function Avatar({ size = 40 }: { size?: number }) {
  const s = useSettingsL();
  return s.logo ? (
    <MediaImg src={s.logo} alt="" style={{ width: size, height: size }} className="shrink-0 rounded-full border border-gold/50 bg-white object-cover" />
  ) : (
    <span style={{ width: size, height: size }} className="grid shrink-0 place-items-center rounded-full border-2 border-gold bg-deep font-display text-[0.55rem] font-bold leading-none text-gold">
      PML
    </span>
  );
}

/** Text posts may carry an optional thumbnail. */
const textThumb = (p: SocialPost) => (p.postType === "text" ? p.thumbnail : undefined);

function ExternalCta({ post }: { post: SocialPost }) {
  if (!isSafeUrl(post.externalUrl)) return null;
  return (
    <a href={post.externalUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 font-sans text-xs font-semibold text-mid hover:underline">
      {t("View original post")} <ExternalLink size={12} />
    </a>
  );
}

export function FacebookPostPreview({ post }: { post: SocialPost }) {
  const s = useSettingsL();
  const [open, setOpen] = useState(false);
  return (
    <article className="overflow-hidden rounded-lg border border-[#dadde1] bg-white font-sans text-[#050505] shadow-sm">
      <header className="flex items-center gap-2.5 p-3.5">
        <Avatar />
        <div className="min-w-0">
          <p className="flex items-center gap-1 text-[0.9rem] font-semibold">{s.shortName} <BadgeCheck size={14} className="text-[#1877F2]" /></p>
          <p className="text-xs text-[#65676b]">{formatDate(post.date)} · {t("Public")}</p>
        </div>
      </header>
      <div className="px-3.5 pb-3 text-[0.92rem] leading-snug">
        <p className="whitespace-pre-line">{post.caption}</p>
        {post.description && <p className="mt-1.5 text-[#65676b]">{post.description}</p>}
      </div>
      {post.postType === "image" && post.image && <MediaImg src={post.image} alt={post.title} className="aspect-[4/3] w-full object-cover" />}
      {textThumb(post) && <MediaImg src={textThumb(post)} alt={post.title} className="aspect-video w-full object-cover" />}
      {post.postType === "video" && <VideoThumb post={post} onPlay={() => setOpen(true)} ratio="aspect-video" />}
      <AttachmentList items={post.attachments} className="px-3.5 py-3" />
      <footer className="flex items-center justify-between border-t border-[#dadde1] px-3.5 py-2 text-[0.8rem] text-[#65676b]">
        <span className="flex gap-4"><span className="flex items-center gap-1"><ThumbsUp size={14} /> {t("Like")}</span><span className="flex items-center gap-1"><MessageCircle size={14} /> {t("Comment")}</span><span className="flex items-center gap-1"><Share2 size={14} /> {t("Share")}</span></span>
        <ExternalCta post={post} />
      </footer>
      <VideoModal post={post} open={open} onClose={() => setOpen(false)} />
    </article>
  );
}

export function XPostPreview({ post }: { post: SocialPost }) {
  const s = useSettingsL();
  const [open, setOpen] = useState(false);
  return (
    <article className="rounded-2xl border border-[#eff3f4] bg-white p-4 font-sans text-[#0f1419] shadow-sm">
      <div className="flex gap-3">
        <Avatar />
        <div className="min-w-0 flex-1">
          <p className="flex flex-wrap items-center gap-1 text-[0.92rem]">
            <span className="font-bold">{s.shortName}</span>
            <BadgeCheck size={15} className="text-[#c8993a]" />
            <span className="text-[#536471]" dir="ltr">{s.social.xHandle || "@pmlkqk"} · {formatDate(post.date, { day: "numeric", month: "short" })}</span>
          </p>
          <p className="mt-1 whitespace-pre-line text-[0.95rem] leading-snug">{post.caption}</p>
          {post.postType === "image" && post.image && <MediaImg src={post.image} alt={post.title} className="mt-3 aspect-video w-full rounded-2xl border border-[#eff3f4] object-cover" />}
          {textThumb(post) && <MediaImg src={textThumb(post)} alt={post.title} className="mt-3 aspect-video w-full rounded-2xl border border-[#eff3f4] object-cover" />}
          {post.postType === "video" && <div className="mt-3 overflow-hidden rounded-2xl"><VideoThumb post={post} onPlay={() => setOpen(true)} ratio="aspect-video" /></div>}
          <AttachmentList items={post.attachments} className="mt-3" />
          <div className="mt-3 flex items-center justify-between text-[#536471]">
            <MessageCircle size={16} /><Repeat2 size={16} /><Heart size={16} /><BarChart2 size={16} />
            <ExternalCta post={post} />
          </div>
        </div>
      </div>
      <VideoModal post={post} open={open} onClose={() => setOpen(false)} />
    </article>
  );
}

export function YoutubePostPreview({ post }: { post: SocialPost }) {
  const s = useSettingsL();
  const [open, setOpen] = useState(false);
  return (
    <article className="font-sans">
      <div className="overflow-hidden rounded-xl">
        <VideoThumb post={post} onPlay={() => setOpen(true)} ratio="aspect-video" />
      </div>
      <div className="mt-3 flex gap-3">
        <Avatar size={36} />
        <div className="min-w-0">
          <h3 className="line-clamp-2 text-[0.98rem] font-semibold leading-snug text-[#0f0f0f]">{post.title}</h3>
          <p className="mt-0.5 text-[0.8rem] text-[#606060]">{s.shortName} · {formatDate(post.date)}</p>
          {post.caption && <p className="mt-1 line-clamp-2 text-[0.8rem] text-[#606060]">{post.caption}</p>}
          <AttachmentList items={post.attachments} className="mt-2" />
          <div className="mt-1"><ExternalCta post={post} /></div>
        </div>
      </div>
      <VideoModal post={post} open={open} onClose={() => setOpen(false)} />
    </article>
  );
}

export function InstagramPostPreview({ post }: { post: SocialPost }) {
  const s = useSettingsL();
  const img = post.image || post.thumbnail;
  return (
    <article className="overflow-hidden rounded-lg border border-[#dbdbdb] bg-white font-sans">
      <header className="flex items-center gap-2.5 px-3 py-2.5">
        <span className="rounded-full bg-[conic-gradient(from_210deg,#feda75,#fa7e1e,#d62976,#962fbf,#4f5bd5,#feda75)] p-[2px]"><span className="block rounded-full bg-white p-[1.5px]"><Avatar size={30} /></span></span>
        <span className="text-[0.85rem] font-semibold text-[#262626]" dir="ltr">{(s.social.instagramHandle || s.shortName).replace(/^@/, "")}</span>
      </header>
      {img && <MediaImg src={img} alt={post.title} className="aspect-square w-full object-cover" />}
      <div className="px-3 py-3">
        <div className="flex items-center gap-3.5 text-[#262626]"><Heart size={21} /><MessageCircle size={21} /><Share2 size={20} /></div>
        <p className="mt-2 text-[0.88rem] text-[#262626]"><span className="me-1.5 font-semibold" dir="ltr">{(s.social.instagramHandle || s.shortName).replace(/^@/, "")}</span>{post.title}{post.caption && <> — {post.caption}</>}</p>
        <AttachmentList items={post.attachments} className="mt-2" />
        <div className="mt-2 flex items-center justify-between">
          <p className="text-[0.68rem] uppercase tracking-wide text-[#8e8e8e]">{formatDate(post.date)}</p>
          <ExternalCta post={post} />
        </div>
      </div>
    </article>
  );
}

/** Shown in a platform column that has an account link but no posts entered yet. */
export function PlatformCta({ platform, url }: { platform: SocialPlatform; url: string }) {
  const m = PLATFORM_META[platform];
  return (
    <a href={url} target="_blank" rel="noopener noreferrer" className="group flex flex-col items-center rounded-md border border-line/70 bg-white px-6 py-10 text-center transition hover:-translate-y-0.5 hover:shadow-[var(--shadow-lift)]">
      <span className="grid h-14 w-14 place-items-center rounded-full text-white" style={{ background: m.color }}><m.Icon size={24} /></span>
      <p className="mt-4 font-display text-xl text-deep">{t(m.cta)}</p>
      <p className="mt-1 font-sans text-sm text-ink-mid">{t("See the latest posts on our official account.")}</p>
      <span className="mt-4 inline-flex items-center gap-1.5 font-sans text-xs font-semibold uppercase tracking-[0.14em] text-gold group-hover:text-deep">{t("Open")} {t(m.label)} <ExternalLink size={13} /></span>
    </a>
  );
}

export function WhatsappPreview({ post }: { post: SocialPost }) {
  const s = useSettingsL();
  const link = isSafeUrl(post.externalUrl) ? post.externalUrl! : s.social.whatsappChannel;
  return (
    <article className="overflow-hidden rounded-xl bg-[#efeae2] p-4 font-sans">
      <div className="max-w-[92%] rounded-lg rounded-tl-none bg-white p-3 shadow-sm">
        <p className="text-[0.78rem] font-semibold text-[#128C7E]">{s.shortName}</p>
        {(post.image || textThumb(post)) && <MediaImg src={post.image || textThumb(post)} alt="" className="my-2 aspect-video w-full rounded object-cover" />}
        <p className="text-[0.9rem] font-semibold text-[#111b21]">{post.title}</p>
        <p className="mt-0.5 whitespace-pre-line text-[0.88rem] text-[#111b21]">{post.caption}</p>
        <AttachmentList items={post.attachments} className="mt-2" />
        <p className="mt-1 text-right text-[0.65rem] text-[#667781]">{formatDate(post.date, { day: "numeric", month: "short" })}</p>
      </div>
      {isSafeUrl(link) && (
        <a href={link} target="_blank" rel="noopener noreferrer" className="mt-3 flex h-10 items-center justify-center rounded-full bg-[#25D366] text-sm font-semibold text-white hover:brightness-95">
          {t("Join Channel")}
        </a>
      )}
    </article>
  );
}

function VideoThumb({ post, onPlay, ratio }: { post: SocialPost; onPlay: () => void; ratio: string }) {
  return (
    <button type="button" onClick={onPlay} className={`group relative block w-full overflow-hidden bg-black ${ratio}`} aria-label={`${t("Play video")}: ${post.title}`}>
      <MediaImg src={post.thumbnail || post.image} alt={post.title} className="h-full w-full object-cover opacity-90 transition-transform duration-700 group-hover:scale-105" />
      <span className="absolute left-1/2 top-1/2 grid h-14 w-20 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-xl bg-[#ff0000]/90 text-white transition-transform group-hover:scale-110">
        <Play size={22} fill="currentColor" />
      </span>
      {post.duration && <span className="absolute bottom-2 right-2 rounded bg-black/80 px-1.5 py-0.5 font-sans text-[0.7rem] font-semibold text-white">{post.duration}</span>}
    </button>
  );
}

function VideoModal({ post, open, onClose }: { post: SocialPost; open: boolean; onClose: () => void }) {
  return (
    <Modal open={open} onClose={onClose} title={post.title} size="lg">
      <div className="bg-black p-2"><VideoPlayer url={post.videoUrl} poster={post.thumbnail} title={post.title} /></div>
      {post.description && <p className="p-5 font-serif text-lg text-ink-mid">{post.description}</p>}
    </Modal>
  );
}

export function SocialPostPreview({ post }: { post: SocialPost }) {
  switch (post.platform) {
    case "facebook": return <FacebookPostPreview post={post} />;
    case "x": return <XPostPreview post={post} />;
    case "youtube": return <YoutubePostPreview post={post} />;
    case "instagram": return <InstagramPostPreview post={post} />;
    default: return <WhatsappPreview post={post} />;
  }
}

export function PlatformHeader({ platform, url, handle }: { platform: SocialPost["platform"]; url?: string; handle?: string }) {
  const m = PLATFORM_META[platform];
  return (
    <div className="mb-5 flex items-center justify-between gap-3 border-b border-line pb-4">
      <div className="flex items-center gap-3">
        <span className="grid h-11 w-11 place-items-center rounded-full text-white" style={{ background: m.color }}><m.Icon size={20} /></span>
        <div>
          <h3 className="font-display text-2xl leading-tight text-deep">{t(m.label)}</h3>
          {handle && <p className="font-sans text-xs font-semibold text-mid" dir="ltr">{handle}</p>}
        </div>
      </div>
      {isSafeUrl(url) && (
        <a href={url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 rounded-full border border-line bg-white px-3 py-1.5 font-sans text-xs font-semibold text-deep hover:border-mid">
          {t(m.cta)} <ExternalLink size={12} />
        </a>
      )}
    </div>
  );
}
