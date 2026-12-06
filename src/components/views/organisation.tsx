"use client";

import { t } from "@/lib/i18n";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { ArrowRight, ChevronDown, Layers, MapPin, Users } from "lucide-react";
import type { Leader, OrgLevel, Province, Wing } from "@/lib/data/types";
import { LEADER_RANKS, ORG_LEVELS, PROVINCES } from "@/lib/data/types";
import { usePublishedL } from "@/lib/data/hooks";
import { levelLabel, provinceLabel, sortLeaders } from "@/lib/data/org";
import { PageHero, SectionHeading, LeaderCard } from "@/components/site/blocks";
import { LeaderModal } from "@/components/site/leader-modal";
import { Reveal, Stagger, StaggerItem } from "@/components/ui/motion";
import { ButtonLink, EmptyState } from "@/components/ui/primitives";
import { Portrait } from "@/components/ui/media";
import { DynamicIcon } from "@/components/icons/dynamic";
import { IMG } from "@/lib/data/seed";
import { cn } from "@/lib/utils";

const BELOW_CENTRAL = ORG_LEVELS.filter((l) => l.value !== "central");

/* ── Shared: office-bearers in order of precedence ──────────────── */
function RankGroups({ leaders, onOpen, small }: { leaders: Leader[]; onOpen: (l: Leader) => void; small?: boolean }) {
  const sorted = sortLeaders(leaders);
  return (
    <Stagger className={cn("flex flex-wrap justify-center", small ? "gap-4" : "gap-5")}>
      {sorted.map((l) => (
        <StaggerItem key={l.id} className={small ? "w-[calc(50%-8px)] sm:w-[200px]" : "w-[calc(50%-10px)] sm:w-[230px] lg:w-[250px]"}>
          <LeaderCard leader={l} onOpen={() => onOpen(l)} />
        </StaggerItem>
      ))}
    </Stagger>
  );
}

/** Leaders of one level (+province), split into sub-units (district names etc.) when the level has them. */
function BodyListing({ leaders, level, onOpen, emptyTitle }: { leaders: Leader[]; level: OrgLevel; onOpen: (l: Leader) => void; emptyTitle: string }) {
  if (!leaders.length) return <EmptyState title={emptyTitle} text={t("Office-bearers will be announced by the Central Secretariat.")} />;
  const hasUnits = !!ORG_LEVELS.find((x) => x.value === level)?.unit;
  if (!hasUnits) return <RankGroups leaders={leaders} onOpen={onOpen} />;
  const units = [...new Set(sortLeaders(leaders).map((l) => l.unit?.trim() || "—"))].sort((a, b) => a.localeCompare(b));
  return (
    <div className="space-y-16">
      {units.map((u) => (
        <div key={u} className="rounded-md border border-line/70 bg-cream/40 p-6 md:p-8">
          <p className="eyebrow mb-1">{t(levelLabel(level))}</p>
          <h3 className="mb-8 font-display text-3xl text-deep">{u}</h3>
          <RankGroups small leaders={leaders.filter((l) => (l.unit?.trim() || "—") === u)} onOpen={onOpen} />
        </div>
      ))}
    </div>
  );
}

function Chip({ active, onClick, children, count }: { active: boolean; onClick: () => void; children: React.ReactNode; count?: number }) {
  return (
    <button
      type="button"
      role="tab"
      aria-selected={active}
      onClick={onClick}
      className={cn("rounded-full border px-4 py-2 font-sans text-xs font-semibold uppercase tracking-wider transition", active ? "border-deep bg-deep text-gold-light" : "border-line bg-white text-deep hover:border-mid")}
    >
      {children}
      {count !== undefined && <span className="ms-1.5 opacity-60">{count}</span>}
    </button>
  );
}

/* ── Organisation chart ─────────────────────────────────────────── */
function StructureChart() {
  return (
    <section id="structure" className="scroll-mt-28 bg-deep py-20 text-white md:py-24">
      <div className="mx-auto max-w-7xl px-6">
        <div className="grid gap-14 lg:grid-cols-[1.1fr_1fr]">
          <div>
            <p className="eyebrow">{t("Party Structure")}</p>
            <h2 className="mt-3 font-display text-4xl font-bold md:text-5xl">{t("From the Centre to Every Union Council")}</h2>
            <p className="mt-4 max-w-xl font-serif text-xl leading-relaxed text-gold-pale/85">
              {t("The party is organised in six tiers. Every tier has its own office-bearers in the same order of precedence, and its own wings.")}
            </p>
            <ol className="mt-10 space-y-3">
              {ORG_LEVELS.map((l, i) => (
                <li key={l.value} className="flex items-center gap-4">
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-gold/50 font-display text-lg text-gold-light">{i + 1}</span>
                  <div className="flex-1 rounded-md border border-white/10 bg-white/[0.04] px-5 py-3">
                    <p className="font-display text-lg">{t(l.label)}</p>
                    <p className="font-sans text-xs text-gold-pale/70">
                      {l.value === "central" ? t("National leadership and central wings") : l.value === "provincial" ? PROVINCES.map((p) => t(p.label)).join(" · ") : t("Main body and wings in every {unit}").replace("{unit}", t(l.unit))}
                    </p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
          <div className="rounded-md border border-gold/25 bg-white/[0.03] p-7 md:p-9">
            <p className="eyebrow">{t("Order of Precedence")}</p>
            <h3 className="mt-2 font-display text-3xl">{t("Office-bearers of every body")}</h3>
            <ol className="mt-7 grid gap-x-6 gap-y-2.5 sm:grid-cols-2">
              {LEADER_RANKS.filter((r) => r.value !== "member" && r.value !== "advisor" && r.value !== "deputy-information-secretary").map((r, i) => (
                <li key={r.value} className="flex items-baseline gap-3 border-b border-white/10 pb-2.5 font-sans text-[0.95rem]">
                  <span className="w-6 shrink-0 text-right font-display text-gold">{i + 1}.</span>
                  <span className="text-white/90">{t(r.group)}</span>
                </li>
              ))}
            </ol>
            <Link href="/wings" className="mt-8 inline-flex items-center gap-2 font-sans text-xs font-semibold uppercase tracking-[0.16em] text-gold hover:text-gold-light">
              <Layers size={14} /> {t("Wings of the party")} <ArrowRight size={14} className="rtl:rotate-180" />
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ── Leadership page ────────────────────────────────────────────── */
export function LeadershipView() {
  const leaders = usePublishedL("leaders");
  const wings = usePublishedL("wings");
  const [open, setOpen] = useState<Leader | null>(null);
  const [level, setLevel] = useState<OrgLevel>("provincial");
  const [province, setProvince] = useState<Province>("punjab");

  const central = useMemo(() => leaders.filter((l) => l.level === "central" && !l.wing), [leaders]);
  const president = sortLeaders(central).find((l) => l.rank === "president");
  const centralBody = central.filter((l) => l !== president);
  const local = leaders.filter((l) => l.level === level && l.province === province && !l.wing);
  const countFor = (lv: OrgLevel, p?: Province) => leaders.filter((l) => l.level === lv && !l.wing && (!p || l.province === p)).length;

  return (
    <>
      <PageHero eyebrow={t("Leadership")} title={t("The People Behind the Movement")} text={t("The central body of the Pakistan Muslim League (Qayyum) and its organisation across every province, division, district, tehsil and union council.")} image={IMG.hall} />

      {president && (
        <section className="bg-geometric py-20 md:py-24">
          <div className="mx-auto max-w-6xl px-6">
            <Reveal>
              <article className="grid overflow-hidden rounded-md bg-white shadow-[var(--shadow-lift)] md:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)]">
                <button onClick={() => setOpen(president)} className="group relative aspect-[4/5] overflow-hidden bg-white md:aspect-auto md:min-h-[480px]" aria-label={`${t("Read biography")}: ${president.name}`}>
                  <Portrait src={president.photo} name={president.name} className="absolute inset-0 h-full w-full !object-top transition-transform duration-700 group-hover:scale-[1.03]" monogramClass="text-7xl" />
                </button>
                <div className="flex flex-col justify-center p-8 md:p-12">
                  <p className="eyebrow">{t("Party President")}</p>
                  <h2 className="mt-2 font-display text-4xl font-bold leading-tight text-deep md:text-5xl">{president.name}</h2>
                  <p className="mt-2 font-sans text-sm font-semibold text-mid">{president.designation}</p>
                  {president.message && <p className="mt-5 border-s-2 border-gold ps-4 font-serif text-xl italic text-mid">“{president.message}”</p>}
                  <p className="mt-5 whitespace-pre-line font-serif text-[1.12rem] leading-relaxed text-ink-mid">{president.bio}</p>
                </div>
              </article>
            </Reveal>
          </div>
        </section>
      )}

      <section id="central-body" className="scroll-mt-28 bg-white py-20 md:py-28">
        <div className="mx-auto max-w-7xl px-6">
          <SectionHeading align="center" eyebrow={t("Central Body")} title={t("Central Office-Bearers")} text={t("Listed in the party's official order of precedence.")} />
          {centralBody.length ? <RankGroups leaders={centralBody} onOpen={setOpen} /> : <EmptyState title={t("Leadership profiles coming soon")} />}
        </div>
      </section>

      <StructureChart />

      <section id="bodies" className="scroll-mt-28 bg-geometric py-20 md:py-28">
        <div className="mx-auto max-w-7xl px-6">
          <SectionHeading align="center" eyebrow={t("Organisational Bodies")} title={t("Provincial, Divisional, District, Tehsil & Union Council Bodies")} text={t("Choose a tier and a province to see its office-bearers.")} />
          <div className="mb-5 flex flex-wrap justify-center gap-2" role="tablist" aria-label={t("Body")}>
            {BELOW_CENTRAL.map((l) => <Chip key={l.value} active={level === l.value} onClick={() => setLevel(l.value)} count={countFor(l.value)}>{t(l.label)}</Chip>)}
          </div>
          <div className="mb-12 flex flex-wrap justify-center gap-2" role="tablist" aria-label={t("Province")}>
            {PROVINCES.map((p) => <Chip key={p.value} active={province === p.value} onClick={() => setProvince(p.value)} count={countFor(level, p.value)}>{t(p.label)}</Chip>)}
          </div>
          <Reveal>
            <div className="mb-10 flex flex-wrap items-center justify-center gap-2 font-sans text-sm text-ink-mid">
              <MapPin size={15} className="text-gold" /> <span className="font-semibold text-deep">{t(provinceLabel(province))}</span> · {t(levelLabel(level))}
            </div>
          </Reveal>
          <BodyListing leaders={local} level={level} onOpen={setOpen} emptyTitle={`${t(provinceLabel(province))} — ${t(levelLabel(level))}`} />
          {wings.length > 0 && (
            <div className="mt-14 rounded-md border border-line/70 bg-white p-6 text-center">
              <p className="eyebrow mb-3">{t("Wings in")} {t(provinceLabel(province))}</p>
              <div className="flex flex-wrap justify-center gap-2">
                {wings.map((w) => (
                  <Link key={w.id} href={`/wings?wing=${w.id}&province=${province}#wing-detail`} className="inline-flex items-center gap-1.5 rounded-full border border-line px-3 py-1.5 font-sans text-xs font-semibold text-deep transition hover:border-gold hover:text-gold">
                    <DynamicIcon name={w.icon} size={13} /> {w.name}
                  </Link>
                ))}
              </div>
            </div>
          )}
        </div>
      </section>
      <LeaderModal leader={open} onClose={() => setOpen(null)} />
    </>
  );
}

/* ── Wings page ─────────────────────────────────────────────────── */
type WingScope = "central" | Province;

export function WingsView() {
  const wings = usePublishedL("wings");
  const leaders = usePublishedL("leaders");
  const [open, setOpen] = useState<Leader | null>(null);
  const [wingId, setWingId] = useState<string>("");
  const [scope, setScope] = useState<WingScope>("central");

  // deep links: /wings?wing=wng-women&province=punjab
  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    const w = q.get("wing");
    const p = q.get("province") as Province | null;
    if (w) setWingId(w);
    if (p && PROVINCES.some((x) => x.value === p)) setScope(p);
  }, []);

  const wing: Wing | undefined = wings.find((w) => w.id === wingId) ?? wings[0];
  const ofWing = leaders.filter((l) => l.wing && l.wing === wing?.id);
  const count = (id: string) => leaders.filter((l) => l.wing === id).length;
  const inScope = scope === "central" ? ofWing.filter((l) => l.level === "central") : ofWing.filter((l) => l.level !== "central" && l.province === scope);
  const levels = scope === "central" ? (["central"] as OrgLevel[]) : BELOW_CENTRAL.map((l) => l.value);

  const choose = (id: string) => {
    setWingId(id);
    requestAnimationFrame(() => document.getElementById("wing-detail")?.scrollIntoView({ behavior: "smooth", block: "start" }));
  };

  return (
    <>
      <PageHero eyebrow={t("Party Wings")} title={t("Every Voice, Organised")} text={t("Thirteen wings bring women, youth, lawyers, workers, ulema, doctors, farmers, students, minorities and more into the heart of the party — at the centre and in every province.")} image={IMG.crowdAerial} />
      <section className="bg-geometric py-20 md:py-24">
        <div className="mx-auto max-w-7xl px-6">
          <SectionHeading align="center" eyebrow={t("Wings")} title={t("Wings of the Party")} text={t("Each wing has a central body and its own bodies in Punjab, Khyber Pakhtunkhwa, Sindh, Balochistan, Gilgit-Baltistan, Azad Jammu & Kashmir and Islamabad — down to division, district, tehsil and union council.")} />
          {wings.length ? (
            <Stagger className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {wings.map((w, i) => (
                <StaggerItem key={w.id}>
                  <button
                    type="button"
                    onClick={() => choose(w.id)}
                    aria-pressed={wing?.id === w.id}
                    className={cn("group flex h-full w-full flex-col rounded-md border bg-white p-6 text-start transition-all duration-300 hover:-translate-y-1 hover:shadow-[var(--shadow-lift)]", wing?.id === w.id ? "border-gold shadow-[var(--shadow-lift)]" : "border-line/70")}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <span className={cn("grid h-12 w-12 place-items-center rounded-full transition-colors", wing?.id === w.id ? "bg-gold text-deep" : "bg-deep text-gold-light group-hover:bg-gold group-hover:text-deep")}><DynamicIcon name={w.icon} size={20} /></span>
                      <span className="font-display text-sm text-ink-soft">{String(i + 1).padStart(2, "0")}</span>
                    </div>
                    <h2 className="mt-4 font-display text-2xl text-deep">{w.name}</h2>
                    {w.nameUrdu && <p lang="ur" dir="rtl" className="font-urdu text-lg leading-loose text-gold">{w.nameUrdu}</p>}
                    <p className="mt-2 flex-1 font-serif text-[1.02rem] leading-relaxed text-ink-mid">{w.description}</p>
                    <span className="mt-4 inline-flex items-center gap-1.5 font-sans text-xs font-semibold uppercase tracking-[0.14em] text-gold">
                      <Users size={13} /> {count(w.id)} {t("office-bearers")} <ChevronDown size={13} />
                    </span>
                  </button>
                </StaggerItem>
              ))}
            </Stagger>
          ) : <EmptyState title={t("Wings will be listed soon")} />}
        </div>
      </section>

      {wing && (
        <section id="wing-detail" className="scroll-mt-24 bg-white py-20 md:py-24">
          <div className="mx-auto max-w-7xl px-6">
            <div className="mb-10 flex flex-wrap items-center gap-5 border-b border-line pb-8">
              <span className="grid h-16 w-16 place-items-center rounded-full bg-deep text-gold-light"><DynamicIcon name={wing.icon} size={28} /></span>
              <div className="min-w-0 flex-1">
                <p className="eyebrow">{t("Wing Bodies")}</p>
                <h2 className="font-display text-4xl font-bold text-deep">{wing.name}</h2>
                {wing.head && <p className="mt-1 font-sans text-sm text-ink-mid"><span className="font-semibold text-deep">{t("Head:")}</span> {wing.head}</p>}
              </div>
            </div>
            <div className="mb-12 flex flex-wrap gap-2" role="tablist" aria-label={t("Province")}>
              <Chip active={scope === "central"} onClick={() => setScope("central")} count={ofWing.filter((l) => l.level === "central").length}>{t("Central")}</Chip>
              {PROVINCES.map((p) => <Chip key={p.value} active={scope === p.value} onClick={() => setScope(p.value)} count={ofWing.filter((l) => l.level !== "central" && l.province === p.value).length}>{t(p.label)}</Chip>)}
            </div>
            {inScope.length ? (
              <div className="space-y-16">
                {levels.map((lv) => {
                  const list = inScope.filter((l) => l.level === lv);
                  if (!list.length) return null;
                  return (
                    <div key={lv}>
                      <p className="eyebrow mb-6">{t(levelLabel(lv))}</p>
                      <BodyListing leaders={list} level={lv} onOpen={setOpen} emptyTitle="" />
                    </div>
                  );
                })}
              </div>
            ) : (
              <EmptyState title={`${wing.name} — ${scope === "central" ? t("Central") : t(provinceLabel(scope))}`} text={t("Office-bearers will be announced by the Central Secretariat.")} />
            )}
            <Reveal className="mt-14 text-center"><ButtonLink href="/membership" icon={<ArrowRight size={16} />}>{t("Join a wing — apply for membership")}</ButtonLink></Reveal>
          </div>
        </section>
      )}
      <LeaderModal leader={open} onClose={() => setOpen(null)} />
    </>
  );
}
