"use client";

import { t } from "@/lib/i18n";
import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowRight, CalendarDays, Play, User } from "lucide-react";
import type { Leader, MediaItem, NewsArticle } from "@/lib/data/types";
import { NEWS_CATEGORIES } from "@/lib/data/types";
import { MediaImg, Portrait } from "@/components/ui/media";
import { ParallaxImage, RevealText, Reveal, Tilt } from "@/components/ui/motion";
import { PLATFORM_META } from "@/components/icons/brand";
import { cn, formatDate, isSafeUrl } from "@/lib/utils";

/* ── Inner page hero ────────────────────────────────────────────── */
export function PageHero({ eyebrow, title, text, image, children }: { eyebrow: string; title: string; text?: string; image?: string; children?: ReactNode }) {
  return (
    <section className="relative isolate flex min-h-[58vh] items-end overflow-hidden bg-deep pb-16 pt-40 md:min-h-[64vh]">
      <ParallaxImage src={image} alt="" className="absolute inset-0 -z-10" strength={50} />
      <div className="absolute inset-0 -z-10 bg-gradient-to-t from-[#04140a] via-[#04140a]/70 to-[#04140a]/35" />
      <div className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_20%_100%,rgba(200,153,58,.18),transparent_55%)]" />
      <div className="mx-auto w-full max-w-7xl px-6">
        <Reveal><p className="eyebrow mb-4 flex items-center gap-3"><span className="h-px w-10 bg-gold" />{eyebrow}</p></Reveal>
        <h1 className="max-w-4xl font-display text-[2.6rem] font-bold leading-[1.05] text-white sm:text-6xl md:text-7xl">
          <RevealText text={title} />
        </h1>
        {text && (
          <Reveal delay={0.35}>
            <p className="mt-6 max-w-2xl font-serif text-xl leading-relaxed text-gold-pale/90">{text}</p>
          </Reveal>
        )}
        {children}
      </div>
    </section>
  );
}

export function SectionHeading({ eyebrow, title, text, align = "left", light, action }: { eyebrow: string; title: string; text?: string; align?: "left" | "center"; light?: boolean; action?: ReactNode }) {
  return (
    <div className={cn("mb-12 flex flex-col gap-6 md:flex-row md:items-end", align === "center" ? "items-center text-center md:flex-col md:items-center" : "md:justify-between")}>
      <Reveal className={cn("max-w-3xl", align === "center" && "mx-auto")}>
        <p className={cn("eyebrow mb-3 flex items-center gap-3", align === "center" && "justify-center")}>
          <span className="h-px w-8 bg-gold" /> {eyebrow} {align === "center" && <span className="h-px w-8 bg-gold" />}
        </p>
        <h2 className={cn("font-display text-4xl font-bold leading-tight md:text-5xl", light ? "text-white" : "text-deep")}>{title}</h2>
        {text && <p className={cn("mt-4 font-serif text-xl leading-relaxed", light ? "text-gold-pale/85" : "text-ink-mid")}>{text}</p>}
      </Reveal>
      {action && <Reveal delay={0.15}>{action}</Reveal>}
    </div>
  );
}

export function TextLink({ href, children, light }: { href: string; children: ReactNode; light?: boolean }) {
  return (
    <Link href={href} className={cn("group inline-flex items-center gap-2 font-sans text-sm font-semibold uppercase tracking-[0.14em]", light ? "text-gold-light" : "text-deep")}>
      <span className="relative">
        {children}
        <span className="absolute -bottom-1 left-0 h-px w-full origin-left scale-x-100 bg-gold transition-transform duration-300 group-hover:scale-x-50" />
      </span>
      <ArrowRight size={16} className="transition-transform group-hover:translate-x-1" />
    </Link>
  );
}

/* ── Leader card ────────────────────────────────────────────────── */
export function LeaderCard({ leader, size = "md", onOpen }: { leader: Leader; size?: "md" | "lg"; onOpen?: () => void }) {
  const socials = (["facebook", "x", "youtube"] as const).filter((k) => isSafeUrl(leader.socials?.[k]));
  return (
    <Tilt className="h-full">
      <article className="group relative h-full overflow-hidden rounded-md bg-deep shadow-[var(--shadow-lift)]">
        <button type="button" onClick={onOpen} className="block w-full text-left" aria-label={`${t("Read biography")}: ${leader.name}`}>
          <div className={cn("relative overflow-hidden", size === "lg" ? "aspect-[4/5]" : "aspect-[3/4]")}>
            <Portrait src={leader.photo} name={leader.name} className="h-full w-full transition-transform duration-700 group-hover:scale-105" />
            <div className="absolute inset-0 bg-gradient-to-t from-[#04140a] via-[#04140a]/25 to-transparent" />
            <div className="absolute inset-x-0 bottom-0 p-5">
              <p className="eyebrow mb-1.5 !text-[0.64rem]">{leader.designation}</p>
              <h3 className={cn("font-display font-bold leading-tight text-white", size === "lg" ? "text-2xl md:text-[1.7rem]" : "text-xl")}>{leader.name}</h3>
              {(leader.unit || leader.region) && <p className="mt-1 font-sans text-xs text-gold-pale/75">{leader.unit || leader.region}</p>}
            </div>
            <span className="absolute left-0 top-0 h-full w-1 origin-top scale-y-0 bg-gold transition-transform duration-500 group-hover:scale-y-100" />
          </div>
        </button>
        {socials.length > 0 && (
          <div className="flex gap-2 border-t border-gold/20 px-5 py-3">
            {socials.map((k) => {
              const { Icon, label } = PLATFORM_META[k];
              return (
                <a key={k} href={leader.socials[k]} target="_blank" rel="noopener noreferrer" aria-label={`${leader.name} — ${t(label)}`} className="text-gold-light/80 hover:text-gold-light">
                  <Icon size={15} />
                </a>
              );
            })}
          </div>
        )}
      </article>
    </Tilt>
  );
}

/* ── News card ──────────────────────────────────────────────────── */
export const categoryLabel = (c: string) => t(NEWS_CATEGORIES.find((x) => x.value === c)?.label ?? c);

export function NewsCard({ article, variant = "default", disableLink }: { article: NewsArticle; variant?: "default" | "feature" | "compact"; disableLink?: boolean }) {
  const Wrapper = ({ children }: { children: ReactNode }) =>
    disableLink ? <div className="group block h-full">{children}</div> : <Link href={`/news/${article.slug}`} className="group block h-full">{children}</Link>;

  if (variant === "feature")
    return (
      <Wrapper>
        <article className="relative h-full min-h-[440px] overflow-hidden rounded-md bg-deep">
          <MediaImg src={article.featuredImage || article.thumbnail} alt={article.title} className="absolute inset-0 h-full w-full object-cover transition-transform duration-[1.2s] group-hover:scale-105" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#04140a] via-[#04140a]/55 to-transparent" />
          <div className="absolute inset-x-0 bottom-0 p-7 md:p-9">
            <span className="mb-3 inline-block bg-gold px-2.5 py-1 font-sans text-[0.65rem] font-bold uppercase tracking-[0.18em] text-deep">{categoryLabel(article.category)}</span>
            <h3 className="font-display text-2xl font-bold leading-tight text-white md:text-[2.1rem]">{article.title}</h3>
            <p className="mt-3 line-clamp-2 max-w-xl font-serif text-lg text-gold-pale/85">{article.description}</p>
            <p className="mt-4 flex items-center gap-2 font-sans text-xs text-gold-light"><CalendarDays size={13} /> {formatDate(article.publishedAt)}</p>
          </div>
        </article>
      </Wrapper>
    );

  if (variant === "compact")
    return (
      <Wrapper>
        <article className="flex gap-4 border-b border-line/70 py-4">
          <div className="h-20 w-24 shrink-0 overflow-hidden rounded">
            <MediaImg src={article.thumbnail || article.featuredImage} alt="" className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-110" />
          </div>
          <div>
            <p className="eyebrow !text-[0.6rem]">{categoryLabel(article.category)}</p>
            <h3 className="mt-1 font-display text-[1.05rem] leading-snug text-deep group-hover:text-mid">{article.title}</h3>
            <p className="mt-1 font-sans text-xs text-ink-soft">{formatDate(article.publishedAt)}</p>
          </div>
        </article>
      </Wrapper>
    );

  return (
    <Wrapper>
      <article className="flex h-full flex-col overflow-hidden rounded-md border border-line/70 bg-white transition-shadow duration-300 hover:shadow-[var(--shadow-lift)]">
        <div className="relative aspect-[16/10] overflow-hidden">
          <MediaImg src={article.thumbnail || article.featuredImage} alt={article.title} className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105" />
          <span className="absolute left-4 top-4 bg-deep/90 px-2.5 py-1 font-sans text-[0.62rem] font-bold uppercase tracking-[0.16em] text-gold-light">{categoryLabel(article.category)}</span>
        </div>
        <div className="flex flex-1 flex-col p-6">
          <p className="flex items-center gap-3 font-sans text-xs text-ink-soft">
            <span className="flex items-center gap-1"><CalendarDays size={12} /> {formatDate(article.publishedAt)}</span>
            <span className="flex items-center gap-1"><User size={12} /> {article.author}</span>
          </p>
          <h3 className="mt-3 font-display text-xl font-bold leading-snug text-deep transition-colors group-hover:text-mid">{article.title}</h3>
          <p className="mt-2 line-clamp-3 font-serif text-[1.05rem] leading-relaxed text-ink-mid">{article.description}</p>
          <span className="mt-auto pt-5 font-sans text-xs font-semibold uppercase tracking-[0.14em] text-gold">{t("Read more →")}</span>
        </div>
      </article>
    </Wrapper>
  );
}

/* ── Media tile ─────────────────────────────────────────────────── */
export function MediaTile({ item, onOpen, className }: { item: MediaItem; onOpen: () => void; className?: string }) {
  return (
    <button type="button" onClick={onOpen} className={cn("group relative block w-full overflow-hidden rounded-md bg-deep text-left", className)} aria-label={item.title}>
      <MediaImg src={item.type === "image" ? item.src : item.thumbnail} alt={item.title} className="h-full w-full object-cover transition-transform duration-[1s] group-hover:scale-105" />
      <div className="absolute inset-0 bg-gradient-to-t from-[#04140a]/90 via-transparent to-transparent opacity-80 transition-opacity group-hover:opacity-100" />
      {item.type === "video" && (
        <span className="absolute left-1/2 top-1/2 grid h-16 w-16 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border border-white/50 bg-white/15 text-white backdrop-blur-md transition-transform group-hover:scale-110">
          <Play size={24} className="ml-1" fill="currentColor" />
        </span>
      )}
      <div className="absolute inset-x-0 bottom-0 translate-y-1 p-4 transition-transform group-hover:translate-y-0">
        <p className="eyebrow !text-[0.6rem]">{t(item.category)}</p>
        <p className="font-display text-lg leading-tight text-white">{item.title}</p>
      </div>
    </button>
  );
}

/* ── Article body renderer (safe: no HTML injection) ────────────── */
export function ArticleBody({ content }: { content: string }) {
  const blocks = content.split(/\n{2,}/).map((b) => b.trim()).filter(Boolean);
  return (
    <div className="prose-brand">
      {blocks.map((b, i) => {
        if (b.startsWith("## ")) return <h2 key={i}>{b.slice(3)}</h2>;
        if (b.startsWith("> ")) return <blockquote key={i}>{b.replace(/^>\s?/gm, "")}</blockquote>;
        if (/^[-*] /m.test(b) && b.split("\n").every((l) => /^[-*] /.test(l)))
          return <ul key={i}>{b.split("\n").map((l, j) => <li key={j}>{l.slice(2)}</li>)}</ul>;
        return <p key={i}>{b}</p>;
      })}
    </div>
  );
}
