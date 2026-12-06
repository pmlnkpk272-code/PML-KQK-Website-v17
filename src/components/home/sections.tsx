"use client";

import { t } from "@/lib/i18n";
import Link from "next/link";
import dynamic from "next/dynamic";
import { useRef, useState, type ReactNode } from "react";
import { motion, useScroll, useTransform, useReducedMotion } from "framer-motion";
import { ArrowRight, ChevronDown, Quote, Users, Sparkles } from "lucide-react";
import type { HomeSectionId, Leader, SiteSettings, SocialPlatform } from "@/lib/data/types";
import { useCollection, usePagesL, usePrefersReducedMotion, usePublishedL, useSettingsL, usePublicStats } from "@/lib/data/hooks";
import { MediaImg, Portrait } from "@/components/ui/media";
import { Reveal, RevealText, Stagger, StaggerItem, ParallaxImage } from "@/components/ui/motion";
import { ButtonLink } from "@/components/ui/primitives";
import { LeaderCard, MediaTile, NewsCard, SectionHeading, TextLink } from "@/components/site/blocks";
import { LeaderModal } from "@/components/site/leader-modal";
import { Lightbox } from "@/components/site/lightbox";
import { PLATFORM_META } from "@/components/icons/brand";
import { socialHandle, useSocialAccounts } from "@/components/site/social";
import { DynamicIcon } from "@/components/icons/dynamic";
import { TickerSection, QuickLinksSection, CarouselSection, PoliciesSection, PressSection, SpotlightSection } from "./sections-extra";
import { HeritageStrip } from "@/components/site/heritage";
import { KeyRoleSection } from "./key-role";
import { cn, formatDate, isSafeUrl } from "@/lib/utils";
import { sortLeaders } from "@/lib/data/org";

const Emblem3D = dynamic(() => import("./emblem-3d"), { ssr: false });

/* ── 1. Hero ────────────────────────────────────────────────────── */
export function HeroSection({ hero, siteName, slogan, preview = false }: { hero: SiteSettings["hero"]; siteName: string; slogan: string; preview?: boolean }) {
  const ref = useRef<HTMLElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] });
  const scale = useTransform(scrollYProgress, [0, 1], reduce || preview ? [1, 1] : [1.06, 1.22]);
  const y = useTransform(scrollYProgress, [0, 1], reduce || preview ? [0, 0] : [0, 140]);
  const fade = useTransform(scrollYProgress, [0, 0.7], [1, 0]);

  return (
    <section ref={ref} className={cn("relative isolate flex items-center overflow-hidden bg-deep", preview ? "min-h-[520px]" : "min-h-[100svh]")} aria-label={t("Introduction")}>
      <motion.div style={{ scale }} className="absolute inset-0 -z-20">
        <MediaImg src={hero.background} alt="" className="h-full w-full object-cover object-[70%_center]" fetchPriority="high" />
      </motion.div>
      {/* keeps the text readable on the left while the artwork stays visible on the right */}
      <div className="absolute inset-0 -z-10 bg-[linear-gradient(100deg,rgba(4,20,10,.96)_0%,rgba(4,20,10,.9)_40%,rgba(4,20,10,.62)_58%,rgba(4,20,10,.18)_78%,rgba(4,20,10,.05)_100%)] rtl:bg-[linear-gradient(260deg,rgba(4,20,10,.96)_0%,rgba(4,20,10,.9)_40%,rgba(4,20,10,.62)_58%,rgba(4,20,10,.18)_78%,rgba(4,20,10,.05)_100%)]" />
      <div className="absolute inset-0 -z-10 bg-gradient-to-t from-[#04140a]/90 via-transparent to-[#04140a]/40" />
      <motion.div style={{ y, opacity: fade }} className="mx-auto w-full max-w-7xl px-6 pb-24 pt-36">
        <div className="max-w-2xl">
          <motion.p initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.8, delay: 0.2 }} className="eyebrow mb-6 flex items-center gap-3">
            <span className="h-px w-12 bg-gold" /> {hero.eyebrow}
          </motion.p>
          <h1 className={cn("font-display font-bold leading-[1.04] text-white drop-shadow-[0_2px_18px_rgba(0,0,0,.45)]", preview ? "text-5xl" : "text-[2.8rem] sm:text-6xl lg:text-[4.6rem]")}>
            <RevealText text={hero.heading} delay={0.3} />{" "}
            <span className="relative inline-block text-gold-light">
              <RevealText text={hero.highlight} delay={0.3 + hero.heading.split(" ").length * 0.07} />
              <motion.span initial={{ scaleX: 0 }} animate={{ scaleX: 1 }} transition={{ duration: 1, delay: 1.2, ease: [0.22, 1, 0.36, 1] }} className="absolute -bottom-1 left-0 h-[3px] w-[92%] origin-left bg-gold rtl:left-auto rtl:right-0 rtl:origin-right" />
            </span>
          </h1>
          <motion.p initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.9, delay: 0.9 }} className="mt-8 font-serif text-xl leading-relaxed text-gold-pale/95 drop-shadow-[0_1px_10px_rgba(0,0,0,.5)] md:text-[1.35rem]">
            {hero.description}
          </motion.p>
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.9, delay: 1.1 }} className="mt-10 flex flex-wrap gap-3">
            <ButtonLink href="/membership" variant="gold" size="lg" icon={<ArrowRight size={18} />}>{hero.ctaPrimary}</ButtonLink>
            <ButtonLink href="/vision" variant="light" size="lg">{hero.ctaSecondary}</ButtonLink>
          </motion.div>
          <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.5, duration: 1 }} className="mt-14 flex items-center gap-3 font-sans text-[0.7rem] uppercase tracking-[0.26em] text-gold-pale/75">
            <span className="h-1 w-1 shrink-0 rotate-45 bg-gold" /> {slogan}
          </motion.p>
        </div>
      </motion.div>
      {!preview && (
        <a href="#home-next" className="absolute bottom-8 left-1/2 flex -translate-x-1/2 flex-col items-center gap-2 font-sans text-[0.65rem] uppercase tracking-[0.3em] text-gold-pale/70 hover:text-gold-light" aria-label={t("Scroll to content")}>
          {t("Scroll")}
          <motion.span animate={reduce ? {} : { y: [0, 8, 0] }} transition={{ repeat: Infinity, duration: 1.8 }}><ChevronDown size={18} /></motion.span>
        </a>
      )}
    </section>
  );
}

/* ── 1b. Party banner ───────────────────────────────────────────── */
function BannerSection() {
  const s = useSettingsL();
  if (!s.banner?.image) return null;
  return (
    <section className="relative overflow-hidden bg-deep pb-12 pt-4 md:pb-14" aria-label={t("Party banner")}>
      <div className="absolute inset-x-0 top-1/2 -z-0 h-1/2 bg-cream" aria-hidden />
      <div className="relative mx-auto max-w-7xl px-6">
        <Reveal>
          <figure className="overflow-hidden rounded-lg border border-gold/35 bg-deep shadow-[0_30px_80px_-25px_rgba(4,20,10,.55)]">
            <MediaImg src={s.banner.image} alt={`${s.siteName} — ${s.slogan}`} className="aspect-[16/9] w-full object-cover" />
          </figure>
          {s.banner.caption && <figcaption className="mx-auto mt-7 max-w-3xl text-center font-serif text-xl italic leading-relaxed text-mid md:text-2xl">{s.banner.caption}</figcaption>}
        </Reveal>
      </div>
    </section>
  );
}

/* ── 2. Leadership introduction ─────────────────────────────────── */
function LeadershipIntro() {
  const leaders = usePublishedL("leaders");
  const [open, setOpen] = useState<Leader | null>(null);
  const central = sortLeaders(leaders.filter((l) => l.level === "central" && !l.wing));
  const president = central.find((l) => l.rank === "president");
  const others = central.filter((l) => l.featured && l.rank !== "president").slice(0, 4);
  const top = [president].filter(Boolean) as Leader[];
  if (!top.length && !others.length) return null;

  return (
    <section className="bg-geometric py-24 md:py-32">
      <div className="mx-auto max-w-7xl px-6">
        <SectionHeading eyebrow={t("Our Leadership")} title={t("Guided by Experience, Driven by Service")} text={t("Meet the people who lead the party's work across Pakistan.")} action={<TextLink href="/leadership">{t("Full leadership")}</TextLink>} />
        <div className={cn("grid gap-8", top.length > 1 ? "lg:grid-cols-2" : "mx-auto max-w-5xl")}>
          {top.map((l, i) => (
            <Reveal key={l.id} delay={i * 0.12}>
              <article className="group grid h-full overflow-hidden rounded-md bg-white shadow-[var(--shadow-brand)] sm:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)]">
                <button onClick={() => setOpen(l)} className="relative aspect-[4/5] overflow-hidden bg-white sm:aspect-auto sm:min-h-[460px]" aria-label={`${t("Read biography")}: ${l.name}`}>
                  <Portrait src={l.photo} name={l.name} className="absolute inset-0 h-full w-full !object-top transition-transform duration-700 group-hover:scale-[1.03]" monogramClass="text-6xl" />
                </button>
                <div className="flex flex-col p-7 md:p-8">
                  <p className="eyebrow">{l.designation}</p>
                  <h3 className="mt-2 font-display text-[1.75rem] font-bold leading-tight text-deep">{l.name}</h3>
                  {l.message ? (
                    <>
                      <Quote className="mt-5 text-gold" size={26} aria-hidden />
                      <p className="mt-2 font-serif text-[1.15rem] italic leading-relaxed text-ink-mid">{l.message}</p>
                    </>
                  ) : (
                    <p className="mt-4 line-clamp-6 whitespace-pre-line font-serif text-[1.1rem] leading-relaxed text-ink-mid">{l.bio}</p>
                  )}
                  <button onClick={() => setOpen(l)} className="mt-auto self-start pt-6 font-sans text-xs font-semibold uppercase tracking-[0.16em] text-gold hover:text-deep">{t("Read biography →")}</button>
                </div>
              </article>
            </Reveal>
          ))}
        </div>
        {others.length > 0 && (
          <Stagger className="mt-8 flex flex-wrap justify-center gap-5">
            {others.map((l) => (
              <StaggerItem key={l.id} className="w-[calc(50%-10px)] md:w-[calc(25%-15px)]"><LeaderCard leader={l} onOpen={() => setOpen(l)} /></StaggerItem>
            ))}
          </Stagger>
        )}
      </div>
      <LeaderModal leader={open} onClose={() => setOpen(null)} />
    </section>
  );
}

/* ── 3. About ───────────────────────────────────────────────────── */
function AboutSection() {
  const { about } = usePagesL();
  return (
    <section className="relative overflow-hidden bg-white py-24 md:py-32">
      <div className="mx-auto grid max-w-7xl items-center gap-14 px-6 lg:grid-cols-2 lg:gap-20">
        <Reveal className="relative">
          <ParallaxImage src={about.image} alt="Minar-e-Pakistan and Badshahi Mosque" className="aspect-[4/5] rounded-md shadow-[var(--shadow-lift)]" />
          <div className="absolute -bottom-6 -right-4 hidden w-56 border-l-4 border-gold bg-deep p-6 shadow-2xl md:block">
            <p className="font-display text-4xl font-bold text-gold-light">{about.stats[1]?.value}</p>
            <p className="mt-1 font-sans text-xs uppercase tracking-[0.18em] text-gold-pale/80">{about.stats[1]?.label}</p>
          </div>
        </Reveal>
        <div>
          <SectionHeading eyebrow={t("About the Organization")} title={about.heading} />
          <Reveal delay={0.1}><p className="-mt-6 font-serif text-[1.35rem] leading-relaxed text-ink">{about.intro}</p></Reveal>
          <div className="mt-8 grid gap-6 sm:grid-cols-2">
            {[["Our Purpose", about.purpose], ["Our Identity", about.identity]].map(([h, body], i) => (
              <Reveal key={h} delay={0.15 + i * 0.1} className="border-t-2 border-gold pt-4">
                <h3 className="font-display text-xl text-deep">{t(h)}</h3>
                <p className="mt-2 font-serif text-[1.05rem] leading-relaxed text-ink-mid">{body}</p>
              </Reveal>
            ))}
          </div>
          <Reveal delay={0.3} className="mt-10"><TextLink href="/about">{t("Read more about us")}</TextLink></Reveal>
        </div>
      </div>
    </section>
  );
}

/* ── 4. Vision & Mission ────────────────────────────────────────── */
function VisionSection() {
  const { vision } = usePagesL();
  return (
    <section className="bg-geometric-dark relative overflow-hidden py-24 md:py-32">
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,rgba(200,153,58,.16),transparent_60%)]" />
      <div className="relative mx-auto max-w-7xl px-6">
        <SectionHeading light eyebrow={t("Vision & Mission")} title={t("The Pakistan We Are Working Towards")} action={<TextLink light href="/vision">{t("Our full vision")}</TextLink>} />
        <div className="grid gap-6 md:grid-cols-2">
          {[["Our Vision", vision.vision], ["Our Mission", vision.mission]].map(([h, body], i) => (
            <Reveal key={h} delay={i * 0.12}>
              <div className="h-full border border-gold/25 bg-white/[0.04] p-8 backdrop-blur-sm md:p-10">
                <p className="font-display text-6xl font-black text-gold/25">0{i + 1}</p>
                <h3 className="mt-2 font-display text-3xl text-gold-light">{t(h)}</h3>
                <p className="mt-4 font-serif text-[1.25rem] leading-relaxed text-gold-pale/90">{body}</p>
              </div>
            </Reveal>
          ))}
        </div>
        <Stagger className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {vision.objectives.slice(0, 3).map((o) => (
            <StaggerItem key={o.title}>
              <div className="group flex h-full gap-4 border-t border-gold/25 pt-6">
                <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-gold text-deep transition-transform group-hover:rotate-12"><DynamicIcon name={o.icon} /></span>
                <div>
                  <h4 className="font-display text-xl text-white">{o.title}</h4>
                  <p className="mt-1 font-serif text-[1.02rem] text-gold-pale/75">{o.text}</p>
                </div>
              </div>
            </StaggerItem>
          ))}
        </Stagger>
      </div>
    </section>
  );
}

/* ── 5. Historical journey ──────────────────────────────────────── */
function HistorySection() {
  const all = usePublishedL("history");
  const key = all.filter((e) => e.category === "foundation" || e.category === "milestone");
  const events = (key.length >= 4 ? key : all).slice(0, 4);
  if (!events.length) return null;
  return (
    <section className="bg-cream py-24 md:py-32">
      <div className="mx-auto max-w-7xl px-6">
        <SectionHeading eyebrow={t("Historical Journey")} title={t("From 1906 to Today")} text={t("A legacy that runs from the All-India Muslim League and Quaid-e-Azam to Khan Abdul Qayyum Khan — and into the future.")} action={<TextLink href="/history">{t("Read full history")}</TextLink>} />
        <HeritageStrip compact />
        <div className="h-16" />
        <div className="relative">
          <div className="absolute left-0 right-0 top-[22px] hidden h-px bg-line md:block" aria-hidden />
          <Stagger className="grid gap-10 md:grid-cols-4 md:gap-6">
            {events.map((e) => (
              <StaggerItem key={e.id}>
                <div className="relative">
                  <span className="relative z-10 grid h-11 w-11 place-items-center rounded-full border-2 border-gold bg-white"><span className="h-3 w-3 rotate-45 bg-deep" /></span>
                  <p className="mt-5 font-display text-2xl font-bold text-gold">{formatDate(e.date)}</p>
                  <h3 className="mt-1 font-display text-xl text-deep">{e.title}</h3>
                  <p className="mt-2 line-clamp-4 font-serif text-[1.03rem] leading-relaxed text-ink-mid">{e.description}</p>
                </div>
              </StaggerItem>
            ))}
          </Stagger>
        </div>
      </div>
    </section>
  );
}

/* ── 6. Latest news ─────────────────────────────────────────────── */
function NewsSection() {
  const news = usePublishedL("news").slice().sort((a, b) => b.publishedAt.localeCompare(a.publishedAt));
  if (!news.length) return null;
  const featured = news.find((n) => n.featured) ?? news[0];
  const rest = news.filter((n) => n.id !== featured.id);
  return (
    <section className="bg-white py-24 md:py-32">
      <div className="mx-auto max-w-7xl px-6">
        <SectionHeading eyebrow={t("Latest News")} title={t("News & Announcements")} action={<TextLink href="/news">{t("All news")}</TextLink>} />
        <div className="grid gap-8 lg:grid-cols-[1.35fr_1fr]">
          <Reveal><NewsCard article={featured} variant="feature" /></Reveal>
          <Reveal delay={0.12}>
            <div className="border-t-2 border-gold">
              {rest.slice(0, 4).map((n) => <NewsCard key={n.id} article={n} variant="compact" />)}
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}

/* ── 7. Media highlights ────────────────────────────────────────── */
function MediaSection() {
  const all = usePublishedL("media");
  const items = (all.filter((m) => m.featured).length >= 3 ? all.filter((m) => m.featured) : all).slice(0, 5);
  const [idx, setIdx] = useState<number | null>(null);
  if (!items.length) return null;
  return (
    <section className="bg-[#06180d] py-24 md:py-32">
      <div className="mx-auto max-w-7xl px-6">
        <SectionHeading light eyebrow={t("Media Highlights")} title={t("Moments From the Movement")} action={<TextLink light href="/media">{t("Open gallery")}</TextLink>} />
        <div className="grid auto-rows-[200px] grid-cols-2 gap-4 md:auto-rows-[240px] md:grid-cols-4">
          {items.map((m, i) => (
            <Reveal key={m.id} delay={i * 0.06} className={cn(i === 0 && "col-span-2 row-span-2", items.length === 4 && i === 3 && "col-span-2", items.length === 2 && "col-span-2")}>
              <MediaTile item={m} onOpen={() => setIdx(i)} className="h-full" />
            </Reveal>
          ))}
        </div>
      </div>
      <Lightbox items={items} index={idx} onIndex={setIdx} />
    </section>
  );
}

/* ── 8. Membership CTA (with selective 3D) ──────────────────────── */
function MembershipSection() {
  const reduce = usePrefersReducedMotion();
  const { applications: appCount } = usePublicStats();
  return (
    <section className="relative isolate overflow-hidden bg-deep py-24 md:py-32">
      <div className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_70%_50%,rgba(30,125,64,.55),transparent_60%)]" />
      <div className="mx-auto grid max-w-7xl items-center gap-10 px-6 lg:grid-cols-2">
        <div>
          <Reveal><p className="eyebrow mb-4 flex items-center gap-3"><span className="h-px w-10 bg-gold" /> {t("Membership")}</p></Reveal>
          <h2 className="font-display text-5xl font-bold leading-[1.05] text-white md:text-6xl"><RevealText text={t("Join the Movement.")} /><br /><span className="text-gold-light"><RevealText text={t("Shape the Future.")} delay={0.25} /></span></h2>
          <Reveal delay={0.3}><p className="mt-6 max-w-xl font-serif text-xl leading-relaxed text-gold-pale/90">{t("Become a member of the party and help build a stronger, prosperous Pakistan. Applications are reviewed by the central secretariat and approved members receive an official membership number.")}</p></Reveal>
          <Reveal delay={0.4} className="mt-9 flex flex-wrap gap-3">
            <ButtonLink href="/membership" variant="gold" size="lg" icon={<ArrowRight size={18} />}>{t("Apply for Membership")}</ButtonLink>
            <ButtonLink href="/membership#track" variant="light" size="lg">{t("Track Application")}</ButtonLink>
          </Reveal>
          <Reveal delay={0.5}>
            <div className="mt-10 flex gap-10 border-t border-gold/20 pt-6 font-sans">
              <div><p className="font-display text-3xl text-gold-light">6</p><p className="text-xs uppercase tracking-[0.18em] text-gold-pale/70">{t("Membership wings")}</p></div>
              <div><p className="font-display text-3xl text-gold-light">{appCount > 0 ? appCount.toLocaleString() : t("Open")}</p><p className="text-xs uppercase tracking-[0.18em] text-gold-pale/70">{appCount > 0 ? t("Applications received") : t("Registration")}</p></div>
            </div>
          </Reveal>
        </div>
        <div className="relative mx-auto aspect-square w-full max-w-[480px]">
          <div className="absolute inset-[8%] rounded-full border border-gold/20" />
          <div className="absolute inset-[18%] rounded-full border border-gold/10" />
          {reduce ? (
            <div className="absolute inset-0 grid place-items-center"><Sparkles className="text-gold-light" size={96} /></div>
          ) : (
            <Emblem3D />
          )}
        </div>
      </div>
    </section>
  );
}

/* ── 9. Social media ────────────────────────────────────────────── */
function SocialSection() {
  const s = useSettingsL();
  const posts = usePublishedL("social");
  const platforms = useSocialAccounts().map((a) => ({ k: a.p, url: a.url }));
  const handle = (k: SocialPlatform) => socialHandle(s, k);
  if (!platforms.length) return null;
  return (
    <section className="bg-geometric py-24 md:py-28">
      <div className="mx-auto max-w-7xl px-6">
        <SectionHeading align="center" eyebrow={t("Stay Connected")} title={t("Follow Us on Social Media")} text={s.social.intro || t("Official updates, speeches and announcements — straight from the party's verified channels.")} />
        <Stagger className={cn("mx-auto grid gap-5 sm:grid-cols-2", platforms.length >= 5 ? "lg:grid-cols-3 xl:grid-cols-5" : platforms.length === 4 ? "lg:grid-cols-4" : platforms.length === 3 ? "lg:grid-cols-3" : "max-w-4xl")}>
          {platforms.map(({ k, url }) => {
            const m = PLATFORM_META[k];
            const latest = posts.find((p) => p.platform === k);
            return (
              <StaggerItem key={k}>
                <div className="group flex h-full flex-col rounded-md border border-line/70 bg-white p-6 transition-all duration-300 hover:-translate-y-1 hover:shadow-[var(--shadow-lift)]">
                  <span className="grid h-12 w-12 place-items-center rounded-full text-white transition-transform group-hover:scale-110" style={{ background: m.color }}><m.Icon size={22} /></span>
                  <h3 className="mt-4 font-display text-xl text-deep">{t(m.label)}</h3>
                  {handle(k) && <p className="font-sans text-xs font-semibold text-mid" dir="ltr">{handle(k)}</p>}
                  {latest && <p className="mt-3 font-sans text-[0.65rem] font-bold uppercase tracking-[0.14em] text-gold">{t("Latest")} · {formatDate(latest.date)}</p>}
                  <p className="mt-1 line-clamp-3 flex-1 font-serif text-[1.02rem] text-ink-mid">{latest ? latest.caption : t("Official updates and announcements.")}</p>
                  {isSafeUrl(url) && <a href={url} target="_blank" rel="noopener noreferrer" className="mt-4 font-sans text-xs font-semibold uppercase tracking-[0.14em] text-gold hover:text-deep">{t(m.cta)} →</a>}
                </div>
              </StaggerItem>
            );
          })}
        </Stagger>
        <Reveal className="mt-10 text-center"><ButtonLink href="/social" variant="outline" icon={<Users size={16} />}>{t("Visit our Social Media Center")}</ButtonLink></Reveal>
      </div>
    </section>
  );
}

const SECTIONS: Record<HomeSectionId, () => ReactNode> = {
  hero: () => null, // rendered separately so it always sits on top
  banner: BannerSection,
  keyrole: () => <KeyRoleSection />,
  ticker: TickerSection,
  quicklinks: QuickLinksSection,
  carousel: CarouselSection,
  policies: PoliciesSection,
  press: PressSection,
  spotlight: SpotlightSection,
  leadership: LeadershipIntro,
  about: AboutSection,
  vision: VisionSection,
  history: HistorySection,
  news: NewsSection,
  media: MediaSection,
  membership: MembershipSection,
  social: SocialSection,
};

export function HomeView() {
  const s = useSettingsL();
  const heroVisible = s.homeSections.find((x) => x.id === "hero")?.visible !== false;
  return (
    <>
      {heroVisible ? <HeroSection hero={s.hero} siteName={s.siteName} slogan={s.slogan} /> : <div className="h-28 bg-deep" />}
      <div id="home-next" />
      {s.homeSections.filter((x) => x.visible && x.id !== "hero").map((x) => {
        const C = SECTIONS[x.id];
        return C ? <C key={x.id} /> : null;
      })}
    </>
  );
}
