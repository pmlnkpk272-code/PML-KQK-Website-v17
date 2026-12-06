"use client";

import { t } from "@/lib/i18n";
import { useMemo, useState } from "react";
import { ArrowRight, CheckCircle2 } from "lucide-react";
import type { Leader } from "@/lib/data/types";
import { usePagesL, usePublishedL } from "@/lib/data/hooks";
import { PageHero, SectionHeading, LeaderCard } from "@/components/site/blocks";
import { LeaderModal } from "@/components/site/leader-modal";
import { Timeline } from "@/components/site/timeline";
import { Reveal, Stagger, StaggerItem, ParallaxImage } from "@/components/ui/motion";
import { ButtonLink, EmptyState } from "@/components/ui/primitives";
import { Portrait } from "@/components/ui/media";
import { DynamicIcon } from "@/components/icons/dynamic";
import { IMG } from "@/lib/data/seed";
import { HeritageStrip } from "@/components/site/heritage";
import { KeyRoleSection } from "@/components/home/key-role";
import { cn } from "@/lib/utils";

/* ── About ──────────────────────────────────────────────────────── */
export function AboutView() {
  const { about, vision } = usePagesL();
  return (
    <>
      <PageHero eyebrow={t("About Us")} title={about.heading} text={about.intro} image={about.image} />
      <section className="bg-white py-24">
        <div className="mx-auto grid max-w-7xl gap-16 px-6 lg:grid-cols-[1fr_1.2fr]">
          <Reveal>
            <p className="eyebrow">{t("Who we are")}</p>
            <p className="mt-4 font-display text-3xl leading-snug text-deep md:text-4xl">{about.purpose}</p>
          </Reveal>
          <Reveal delay={0.1} className="space-y-5 font-serif text-[1.22rem] leading-relaxed text-ink-mid">
            <p>{about.identity}</p>
            {about.body.split(/\n{2,}/).map((p, i) => <p key={i}>{p}</p>)}
          </Reveal>
        </div>
      </section>
      <section className="bg-geometric-dark py-20">
        <Stagger className="mx-auto grid max-w-7xl grid-cols-2 gap-8 px-6 md:grid-cols-4">
          {about.stats.map((s) => (
            <StaggerItem key={s.label} className="border-l-2 border-gold pl-5">
              <p className="font-display text-5xl font-bold text-gold-light">{s.value}</p>
              <p className="mt-2 font-sans text-xs uppercase tracking-[0.2em] text-gold-pale/80">{s.label}</p>
            </StaggerItem>
          ))}
        </Stagger>
      </section>
      <section className="bg-white py-24">
        <div className="mx-auto max-w-7xl px-6">
          <SectionHeading align="center" eyebrow={t("Our Identity")} title={t("Seal, Symbol & Motto")} text={t("The official seal of the Pakistan Muslim League (Qayyum), our election symbol — the Gun — and our slogan, Awam Ka Pakistan, Hum Sab Ka Pakistan.")} />
          <Stagger className="grid gap-8 md:grid-cols-3">
            {[
              { src: "/brand/logo.webp", title: t("Party Seal"), text: t("Crescent and star on the green of our flag, encircled by the party's name and motto.") },
              { src: "/brand/election-symbol.webp", title: t("Election Symbol — Gun"), text: t("The party contested the 2024 general election under the Gun symbol (بندوق).") },
              { src: "/brand/campaign-emblem.webp", title: t("Our Legacy"), text: t("Carrying forward the mission of Quaid-e-Azam, Khan Abdul Qayyum Khan and Syed Faqir Hussain Bukhari.") },
            ].map((x) => (
              <StaggerItem key={x.src}>
                <figure className="group flex h-full flex-col items-center rounded-md border border-line/70 bg-cream p-8 text-center transition hover:-translate-y-1 hover:shadow-[var(--shadow-lift)]">
                  <img src={x.src} alt={x.title} loading="lazy" className="h-56 w-56 object-contain drop-shadow-lg transition-transform duration-500 group-hover:scale-[1.03]" />
                  <figcaption className="mt-6">
                    <span className="block font-display text-2xl text-deep">{x.title}</span>
                    <span className="mt-2 block font-serif text-[1.05rem] leading-relaxed text-ink-mid">{x.text}</span>
                  </figcaption>
                </figure>
              </StaggerItem>
            ))}
          </Stagger>
          <div className="mt-12 text-center">
            <p lang="ur" dir="rtl" className="font-urdu text-3xl leading-[2.2] text-mid">عوام کا پاکستان · ہم سب کا پاکستان</p>
            <p className="mt-1 font-sans text-xs font-semibold uppercase tracking-[0.3em] text-gold">Awam Ka Pakistan · Hum Sab Ka Pakistan</p>
          </div>
        </div>
      </section>
      <section className="bg-cream py-24">
        <div className="mx-auto grid max-w-7xl items-center gap-14 px-6 lg:grid-cols-2">
          <ParallaxImage src={IMG.faisalDay} alt="Faisal Mosque, Islamabad" className="aspect-[5/4] rounded-md" />
          <div>
            <SectionHeading eyebrow={t("Our Values")} title={t("What Guides Every Decision")} />
            <div className="-mt-4 flex flex-wrap gap-3">
              {vision.values.map((v) => (
                <span key={v} className="rounded-full border border-gold bg-white px-5 py-2 font-display text-lg text-deep">{v}</span>
              ))}
            </div>
            <ul className="mt-8 space-y-3">
              {vision.principles.slice(0, 4).map((p) => (
                <li key={p} className="flex gap-3 font-serif text-[1.1rem] text-ink-mid"><CheckCircle2 className="mt-1 shrink-0 text-mid" size={18} /> {p}</li>
              ))}
            </ul>
            <div className="mt-9 flex flex-wrap gap-3">
              <ButtonLink href="/vision" icon={<ArrowRight size={16} />}>{t("Vision & Mission")}</ButtonLink>
              <ButtonLink href="/history" variant="outline">{t("Our History")}</ButtonLink>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}

/* ── History ────────────────────────────────────────────────────── */
export function HistoryView() {
  const events = usePublishedL("history");
  return (
    <>
      <PageHero eyebrow={t("Our History")} title={t("From 1906 to Today")} text={t("From the founding of the All-India Muslim League and the leadership of Quaid-e-Azam to Khan Abdul Qayyum Khan — the legacy we carry forward.")} image={IMG.minar} />
      <KeyRoleSection compactHeader />
      <section id="heritage" className="scroll-mt-24 bg-geometric-dark py-20 md:py-28">
        <div className="mx-auto max-w-7xl px-6">
          <SectionHeading light eyebrow={t("Our Heritage")} title={t("Leaders Who Shaped the Muslim League")} text={t("The founders and leaders whose vision and service our party carries forward.")} />
          <HeritageStrip light />
        </div>
      </section>
      <section className="bg-geometric py-24 md:py-32">
        <div className="mx-auto mb-14 max-w-6xl px-6"><SectionHeading align="center" eyebrow={t("Timeline")} title={t("The Journey, Year by Year")} /></div>
        <div className="mx-auto max-w-6xl px-6">
          {events.length ? <Timeline events={events} /> : <EmptyState title={t("History is being documented")} text={t("Historical milestones will be published soon.")} />}
        </div>
      </section>
    </>
  );
}

/* ── Vision & Mission ───────────────────────────────────────────── */
export function VisionView() {
  const { vision } = usePagesL();
  return (
    <>
      <PageHero eyebrow={t("Vision & Mission")} title={t("Principles Before Politics")} text={vision.vision} image={vision.image} />
      <section className="bg-white py-24 md:py-32">
        <div className="mx-auto max-w-5xl px-6">
          {[["Vision", vision.vision], ["Mission", vision.mission], ["Ideology", vision.ideology]].map(([h, body], i) => (
            <Reveal key={h} className="grid gap-6 border-t border-line py-12 md:grid-cols-[220px_1fr]">
              <div>
                <p className="font-display text-5xl font-black text-gold/40">0{i + 1}</p>
                <h2 className="mt-1 font-display text-3xl text-deep">{t(h)}</h2>
              </div>
              <p className="font-display text-2xl leading-snug text-ink md:text-[1.9rem]">{body}</p>
            </Reveal>
          ))}
        </div>
      </section>
      <section className="bg-geometric-dark py-24">
        <div className="mx-auto grid max-w-7xl gap-16 px-6 lg:grid-cols-2">
          <div>
            <span id="principles" className="block scroll-mt-28" />
            <SectionHeading light eyebrow={t("Core Principles")} title={t("What We Stand For")} />
            <ol className="-mt-2 space-y-5">
              {vision.principles.map((p, i) => (
                <Reveal key={p} as="li" delay={i * 0.06} className="flex gap-5 border-b border-gold/20 pb-5">
                  <span className="font-display text-2xl text-gold">{String(i + 1).padStart(2, "0")}</span>
                  <span className="font-serif text-xl text-gold-pale/90">{p}</span>
                </Reveal>
              ))}
            </ol>
          </div>
          <div>
            <SectionHeading light eyebrow={t("Our Values")} title={t("The Character of the Party")} />
            <Stagger className="-mt-2 grid grid-cols-2 gap-4">
              {vision.values.map((v) => (
                <StaggerItem key={v}>
                  <div className="border border-gold/25 bg-white/[0.04] px-6 py-8 text-center">
                    <p className="font-display text-2xl text-gold-light">{v}</p>
                  </div>
                </StaggerItem>
              ))}
            </Stagger>
          </div>
        </div>
      </section>
      <section className="bg-cream py-24 md:py-32">
        <div className="mx-auto max-w-7xl px-6">
          <SectionHeading eyebrow={t("Public Welfare Objectives")} title={t("Where We Will Make a Difference")} align="center" />
          <Stagger className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {vision.objectives.map((o) => (
              <StaggerItem key={o.title}>
                <div className="group h-full border-t-[3px] border-gold bg-white p-8 shadow-[var(--shadow-brand)] transition hover:-translate-y-1">
                  <span className="grid h-14 w-14 place-items-center rounded-full bg-deep text-gold-light transition-transform group-hover:scale-110"><DynamicIcon name={o.icon} size={24} /></span>
                  <h3 className="mt-5 font-display text-2xl text-deep">{o.title}</h3>
                  <p className="mt-2 font-serif text-[1.1rem] leading-relaxed text-ink-mid">{o.text}</p>
                </div>
              </StaggerItem>
            ))}
          </Stagger>
          <Reveal className="mt-14 text-center"><ButtonLink href="/membership" variant="primary" size="lg" icon={<ArrowRight size={18} />}>{t("Join us in this mission")}</ButtonLink></Reveal>
        </div>
      </section>
    </>
  );
}
