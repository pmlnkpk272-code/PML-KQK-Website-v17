"use client";

import { t, getActiveLang } from "@/lib/i18n";
import Link from "next/link";
import { useEffect, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowRight, BookOpen, CalendarDays, ChevronLeft, ChevronRight, Images, UserPlus, Megaphone } from "lucide-react";
import { usePublishedL, useSettingsL } from "@/lib/data/hooks";
import { MediaImg } from "@/components/ui/media";
import { Reveal, Stagger, StaggerItem, ParallaxImage } from "@/components/ui/motion";
import { ButtonLink } from "@/components/ui/primitives";
import { SectionHeading, TextLink } from "@/components/site/blocks";
import { DynamicIcon } from "@/components/icons/dynamic";
import { cn, formatDate } from "@/lib/utils";

/* ── News ticker ────────────────────────────────────────────────── */
export function TickerSection() {
  const s = useSettingsL();
  const reduce = useReducedMotion();
  const news = usePublishedL("news").slice().sort((a, b) => b.publishedAt.localeCompare(a.publishedAt));
  const items = (s.ticker.source === "featured" ? news.filter((n) => n.featured) : news).slice(0, 6);
  if (!items.length) return null;
  const row = (
    <div className="flex shrink-0 items-center">
      {items.map((n) => (
        <Link key={n.id} href={`/news/${n.slug}`} className="flex items-center gap-3 whitespace-nowrap px-6 font-sans text-sm text-white/90 hover:text-gold-light">
          <span className="h-1.5 w-1.5 rotate-45 bg-gold" /> {n.title}
        </Link>
      ))}
    </div>
  );
  return (
    <section aria-label={t("Latest headlines")} className="relative z-10 flex h-12 items-stretch overflow-hidden border-y border-gold/40 bg-[#06180d]">
      <span className="z-10 flex shrink-0 items-center gap-2 bg-gold px-4 font-sans text-xs font-bold uppercase tracking-[0.16em] text-deep md:px-6">
        <Megaphone size={14} /> {s.ticker.label}
      </span>
      <div className="group relative flex flex-1 items-center overflow-hidden">
        <div className={cn("flex", !reduce && "animate-[ticker_40s_linear_infinite] group-hover:[animation-play-state:paused]")}>
          {row}
          {!reduce && <div aria-hidden className="flex">{row}</div>}
        </div>
      </div>
      <Link href="/news" className="z-10 hidden shrink-0 items-center gap-1 border-l border-gold/30 px-5 font-sans text-xs font-semibold uppercase tracking-wider text-gold-light hover:text-white md:flex">
        {t("Read more")} <ArrowRight size={13} />
      </Link>
    </section>
  );
}

/* ── Quick links ────────────────────────────────────────────────── */
export function QuickLinksSection() {
  const s = useSettingsL();
  const links = [
    { href: "/membership", icon: UserPlus, title: `${t("Join")} ${s.shortName}`, text: t("Become a member and receive your Application ID instantly.") },
    { href: "/news?category=event", icon: CalendarDays, title: t("Events"), text: t("Conventions, rallies and community programmes near you.") },
    { href: "/media", icon: Images, title: t("Media"), text: t("Photographs, videos, press conferences and party anthems.") },
    { href: "/constitution", icon: BookOpen, title: t("Party Constitution"), text: t("Our aims, membership rules and organisational structure.") },
  ];
  return (
    <section className="relative bg-cream pb-6 pt-14">
      <Stagger className="mx-auto grid max-w-7xl gap-4 px-6 sm:grid-cols-2 lg:grid-cols-4">
        {links.map((l) => (
          <StaggerItem key={l.href}>
            <Link href={l.href} className="group flex h-full gap-4 rounded-md border border-line/70 bg-white p-6 transition-all duration-300 hover:-translate-y-1 hover:border-gold hover:shadow-[var(--shadow-lift)]">
              <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-deep text-gold-light transition-colors group-hover:bg-gold group-hover:text-deep"><l.icon size={20} /></span>
              <span>
                <span className="block font-display text-xl text-deep">{l.title}</span>
                <span className="mt-1 block font-serif text-[1.02rem] leading-snug text-ink-mid">{l.text}</span>
              </span>
            </Link>
          </StaggerItem>
        ))}
      </Stagger>
    </section>
  );
}

/* ── Photo carousel (English + Urdu captions) ───────────────────── */
export function CarouselSection() {
  const media = usePublishedL("media").filter((m) => m.type === "image" && m.src);
  const slides = (media.filter((m) => m.featured || m.captionUrdu).length >= 2 ? media.filter((m) => m.featured || m.captionUrdu) : media).slice(0, 6);
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  const reduce = useReducedMotion();
  useEffect(() => {
    if (reduce || paused || slides.length < 2) return;
    const t = setInterval(() => setI((x) => (x + 1) % slides.length), 6000);
    return () => clearInterval(t);
  }, [reduce, paused, slides.length]);
  if (!slides.length) return null;
  const cur = slides[i % slides.length];
  const go = (d: number) => setI((x) => (x + d + slides.length) % slides.length);

  return (
    <section aria-roledescription="carousel" aria-label={t("Photo highlights")} className="relative isolate h-[72vh] min-h-[460px] overflow-hidden bg-deep" onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}>
      <AnimatePresence mode="sync">
        <motion.div key={cur.id} className="absolute inset-0 -z-10" initial={{ opacity: 0, scale: 1.08 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} transition={{ duration: 1.2, ease: "easeOut" }}>
          <MediaImg src={cur.src} alt={cur.title} className="h-full w-full object-cover" />
        </motion.div>
      </AnimatePresence>
      <div className="absolute inset-0 -z-10 bg-gradient-to-t from-[#04140a] via-[#04140a]/40 to-transparent" />
      <div className="mx-auto flex h-full max-w-7xl flex-col justify-end px-6 pb-14">
        <AnimatePresence mode="wait">
          <motion.div key={cur.id} initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -12 }} transition={{ duration: 0.6 }} className="grid items-end gap-4 md:grid-cols-2">
            <div>
              <p className="eyebrow">{t(cur.category)}</p>
              <h2 className="mt-2 font-display text-3xl font-bold text-white md:text-5xl">{cur.title}</h2>
              <p className="mt-2 max-w-lg font-serif text-xl text-gold-pale/90">{cur.caption}</p>
            </div>
            {cur.captionUrdu && getActiveLang() !== "ur" && <p lang="ur" dir="rtl" className="font-urdu text-2xl leading-[2.2] text-gold-light md:text-right md:text-3xl">{cur.captionUrdu}</p>}
          </motion.div>
        </AnimatePresence>
        <div className="mt-8 flex items-center justify-between gap-4">
          <div className="flex gap-2" role="tablist" aria-label={t("Choose slide")}>
            {slides.map((s, j) => (
              <button key={s.id} role="tab" aria-selected={j === i} aria-label={`${j + 1}: ${s.title}`} onClick={() => setI(j)} className={cn("h-1.5 rounded-full transition-all", j === i ? "w-10 bg-gold" : "w-5 bg-white/40 hover:bg-white/70")} />
            ))}
          </div>
          <div className="flex gap-2">
            <button aria-label={t("Previous slide")} onClick={() => go(-1)} className="grid h-11 w-11 place-items-center rounded-full border border-white/40 text-white hover:border-gold hover:bg-gold hover:text-deep"><ChevronLeft size={20} /></button>
            <button aria-label={t("Next slide")} onClick={() => go(1)} className="grid h-11 w-11 place-items-center rounded-full border border-white/40 text-white hover:border-gold hover:bg-gold hover:text-deep"><ChevronRight size={20} /></button>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ── Manifesto priority tiles ───────────────────────────────────── */
export function PoliciesSection() {
  const policies = usePublishedL("policies").slice(0, 6);
  if (!policies.length) return null;
  return (
    <section className="bg-cream py-24 md:py-32">
      <div className="mx-auto max-w-7xl px-6">
        <SectionHeading eyebrow={t("Our Manifesto")} title={t("Priorities for a Prosperous Pakistan")} text={t("The policy areas where we will make a measurable difference.")} action={<TextLink href="/manifesto">{t("Read the manifesto")}</TextLink>} />
        <Stagger className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {policies.map((p) => (
            <StaggerItem key={p.id}>
              <Link href={`/manifesto#${p.slug}`} className="group relative block aspect-[4/3] overflow-hidden rounded-md bg-deep">
                <MediaImg src={p.image} alt="" className="absolute inset-0 h-full w-full object-cover opacity-70 transition-all duration-700 group-hover:scale-105 group-hover:opacity-50" />
                <div className="absolute inset-0 bg-gradient-to-t from-[#04140a] via-[#04140a]/50 to-transparent" />
                <div className="absolute inset-0 flex flex-col justify-end p-6">
                  <span className="mb-4 grid h-11 w-11 place-items-center rounded-full bg-gold text-deep transition-transform group-hover:-translate-y-1"><DynamicIcon name={p.icon} size={19} /></span>
                  <h3 className="font-display text-2xl font-bold text-white">{p.title}</h3>
                  <p className="mt-1 max-h-0 overflow-hidden font-serif text-[1.02rem] text-gold-pale/90 opacity-0 transition-all duration-500 group-hover:max-h-24 group-hover:opacity-100">{p.summary}</p>
                </div>
              </Link>
            </StaggerItem>
          ))}
        </Stagger>
      </div>
    </section>
  );
}

/* ── Press updates + publications ───────────────────────────────── */
export function PressSection() {
  const press = usePublishedL("news").filter((n) => n.category === "press-release" || n.category === "announcement").sort((a, b) => b.publishedAt.localeCompare(a.publishedAt)).slice(0, 5);
  const pubs = usePublishedL("publications").slice().sort((a, b) => b.date.localeCompare(a.date)).slice(0, 4);
  if (!press.length && !pubs.length) return null;
  return (
    <section className="bg-white py-24">
      <div className="mx-auto grid max-w-7xl gap-14 px-6 lg:grid-cols-[1.3fr_1fr]">
        <div>
          <SectionHeading eyebrow={t("Press Updates")} title={t("Statements & Announcements")} action={<TextLink href="/news?category=press-release">{t("View all")}</TextLink>} />
          <ol className="-mt-4 border-t-2 border-gold">
            {press.map((n, i) => (
              <Reveal key={n.id} as="li" delay={i * 0.05}>
                <Link href={`/news/${n.slug}`} className="group grid grid-cols-[74px_1fr] gap-5 border-b border-line/70 py-5">
                  <span className="text-center">
                    <span className="block font-display text-3xl font-bold leading-none text-deep">{new Date(n.publishedAt).getDate() || ""}</span>
                    <span className="mt-1 block font-sans text-[0.65rem] font-semibold uppercase tracking-[0.18em] text-gold">{formatDate(n.publishedAt, { month: "short", year: "numeric" })}</span>
                  </span>
                  <span>
                    <span className="font-sans text-[0.62rem] font-bold uppercase tracking-[0.18em] text-ink-soft">{n.category === "press-release" ? t("Press Release") : t("Announcement")}</span>
                    <span className="mt-1 block font-display text-xl leading-snug text-deep transition-colors group-hover:text-mid">{n.title}</span>
                  </span>
                </Link>
              </Reveal>
            ))}
          </ol>
        </div>
        <div>
          <SectionHeading eyebrow={t("Publications")} title={t("Newsletters & Reports")} action={<TextLink href="/publications">{t("View all")}</TextLink>} />
          <div className="-mt-4 grid grid-cols-2 gap-4">
            {pubs.map((p, i) => (
              <Reveal key={p.id} delay={i * 0.06}>
                <Link href="/publications" className="group block">
                  <div className="relative aspect-[3/4] overflow-hidden rounded-sm border border-line bg-deep shadow-[var(--shadow-brand)] transition-transform duration-500 group-hover:-translate-y-1 group-hover:rotate-[-1deg]">
                    <MediaImg src={p.cover} alt="" className="h-full w-full object-cover opacity-60" />
                    <div className="absolute inset-0 flex flex-col justify-between bg-gradient-to-b from-deep/80 via-transparent to-deep/90 p-4">
                      <span className="font-sans text-[0.6rem] font-bold uppercase tracking-[0.2em] text-gold-light">{p.title}</span>
                      <span className="font-display text-xl font-bold leading-tight text-white">{p.edition}</span>
                    </div>
                  </div>
                </Link>
              </Reveal>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

/* ── Featured initiative (editorial spotlight) ──────────────────── */
export function SpotlightSection() {
  const { spotlight: sp } = useSettingsL();
  if (!sp.title) return null;
  return (
    <section className="relative isolate overflow-hidden bg-deep">
      <div className="grid lg:grid-cols-2">
        {sp.fit === "contain" ? (
          <div className="grid min-h-[340px] place-items-center bg-white p-8 lg:min-h-[560px]">
            <Reveal><MediaImg src={sp.image} alt={sp.title} className="mx-auto max-h-[460px] w-full max-w-[460px] object-contain drop-shadow-xl" /></Reveal>
          </div>
        ) : (
          <ParallaxImage src={sp.image} alt="" className="min-h-[340px] lg:min-h-[560px]" />
        )}
        <div className="bg-geometric-dark flex items-center px-6 py-16 md:px-16">
          <div className="max-w-xl">
            <Reveal><p className="eyebrow mb-4 flex items-center gap-3"><span className="h-px w-10 bg-gold" />{sp.eyebrow}</p></Reveal>
            <Reveal delay={0.1}><h2 className="font-display text-4xl font-bold leading-tight text-white md:text-5xl">{sp.title}</h2></Reveal>
            <Reveal delay={0.2}><p className="mt-5 font-serif text-xl leading-relaxed text-gold-pale/90">{sp.text}</p></Reveal>
            {sp.linkHref && <Reveal delay={0.3} className="mt-8"><ButtonLink href={sp.linkHref} variant="gold" size="lg" icon={<ArrowRight size={18} />}>{sp.linkLabel || t("Read more")}</ButtonLink></Reveal>}
          </div>
        </div>
      </div>
    </section>
  );
}

