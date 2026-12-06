"use client";

import { api, ApiError } from "@/lib/api/client";
import { validators } from "@/lib/data/validation";

import { t } from "@/lib/i18n";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useMemo, useState, type FormEvent } from "react";
import { ArrowRight, BookOpen, CheckCircle2, Download, ExternalLink, FileText, Lightbulb, Mail, MapPin, Users } from "lucide-react";
import { TALENT_FIELDS } from "@/lib/data/types";
import { usePagesL, usePublishedL, useSettingsL, useMediaUrl } from "@/lib/data/hooks";
import { PageHero, SectionHeading } from "@/components/site/blocks";
import { Reveal, Stagger, StaggerItem } from "@/components/ui/motion";
import { Button, ButtonLink, EmptyState, SelectField, TextArea, TextField } from "@/components/ui/primitives";
import { MediaImg, Portrait } from "@/components/ui/media";
import { useToast } from "@/components/ui/feedback";
import { DynamicIcon } from "@/components/icons/dynamic";
import { IMG } from "@/lib/data/seed";
import { EXTRA_IMG } from "@/lib/data/seed-extra";
import { cn, formatDate, isSafeLink, isSafeUrl } from "@/lib/utils";
import { MANIFESTO_INTRO } from "@/lib/data/seed-manifesto";
import { getActiveLang } from "@/lib/i18n";

/* ── Manifesto ──────────────────────────────────────────────────── */
export function ManifestoView() {
  const policies = usePublishedL("policies");
  const { manifesto } = usePagesL();
  const blob = useMediaUrl(manifesto?.fileUrl?.startsWith("media:") ? manifesto.fileUrl : undefined);
  const file = blob ?? (isSafeLink(manifesto?.fileUrl) ? manifesto?.fileUrl : undefined);
  const intro = getActiveLang() === "ur" ? MANIFESTO_INTRO.ur : MANIFESTO_INTRO.en;
  return (
    <>
      <PageHero eyebrow={t("Manifesto")} title={t("Our Promise to the People")} text={t("The manifesto of the Pakistan Muslim League (Qayyum): the Quaid's principles turned into a practical plan for every Pakistani.")} image={EXTRA_IMG.clockTower}>
        {file && <ButtonLink external href={file} variant="gold" className="mt-8" icon={<Download size={16} />}>{t("Download the manifesto (PDF)")}</ButtonLink>}
      </PageHero>

      {/* Foundation: the Quaid's address of 11 August 1947 */}
      <section className="bg-geometric py-20 md:py-24">
        <div className="mx-auto grid max-w-6xl gap-12 px-6 lg:grid-cols-[1.15fr_1fr] lg:items-center">
          <div>
            <Reveal><p className="eyebrow">{t("Our Foundation")}</p></Reveal>
            <Reveal delay={0.06}><h2 className="mt-2 font-display text-4xl font-bold text-deep md:text-5xl">{t("The Quaid's Guiding Principles")}</h2></Reveal>
            <Reveal delay={0.12}><p className="mt-5 font-serif text-xl leading-relaxed text-ink-mid">{intro.lead}</p></Reveal>
            <Reveal delay={0.18}>
              <blockquote className="mt-6 border-s-4 border-gold bg-white/70 px-6 py-5 font-display text-2xl italic leading-snug text-mid">“{intro.quote}”<footer className="mt-3 font-sans text-xs font-semibold not-italic uppercase tracking-[0.16em] text-gold">{t("Quaid-e-Azam Muhammad Ali Jinnah · 11 August 1947")}</footer></blockquote>
            </Reveal>
            <Reveal delay={0.24}><p className="mt-6 font-serif text-xl leading-relaxed text-ink-mid">{intro.after}</p></Reveal>
          </div>
          <Reveal delay={0.1}>
            <ol className="rounded-md bg-deep p-7 text-white shadow-[var(--shadow-lift)] md:p-9">
              {intro.principles.map((x, i) => (
                <li key={x} className="flex items-center gap-4 border-b border-white/10 py-3.5 last:border-0">
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full border border-gold/60 font-display text-gold-light">{i + 1}</span>
                  <span className="font-display text-xl">{x}</span>
                </li>
              ))}
            </ol>
          </Reveal>
        </div>
      </section>

      <nav aria-label={t("Manifesto sections")} className="sticky top-[74px] z-30 border-y border-line bg-white/95 backdrop-blur">
        <div className="thin-scroll mx-auto flex max-w-7xl gap-1 overflow-x-auto px-6 py-2">
          {policies.map((p) => (
            <a key={p.id} href={`#${p.slug}`} className="flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-1.5 font-sans text-xs font-semibold uppercase tracking-wider text-deep hover:bg-gold-pale">
              <DynamicIcon name={p.icon} size={14} /> {p.title}
            </a>
          ))}
        </div>
      </nav>
      {policies.length ? (
        policies.map((p, i) => (
          <section key={p.id} id={p.slug} className={cn("scroll-mt-36 py-16 md:py-20", i % 2 ? "bg-cream" : "bg-white")}>
            <div className={cn("mx-auto grid max-w-6xl gap-10 px-6", p.image ? "items-center lg:grid-cols-2" : "lg:grid-cols-[280px_1fr]")}>
              {p.image ? (
                <Reveal className={cn(i % 2 && "lg:order-2")}>
                  <div className="relative aspect-[4/3] overflow-hidden rounded-md bg-deep shadow-[var(--shadow-lift)]">
                    <MediaImg src={p.image} alt="" className="h-full w-full object-cover" />
                    <span className="absolute left-5 top-5 grid h-14 w-14 place-items-center rounded-full bg-gold text-deep shadow-lg"><DynamicIcon name={p.icon} size={24} /></span>
                  </div>
                </Reveal>
              ) : (
                <Reveal>
                  <div className="flex items-center gap-4 lg:block">
                    <span className="grid h-16 w-16 shrink-0 place-items-center rounded-full bg-deep text-gold-light shadow-[var(--shadow-brand)] lg:h-20 lg:w-20"><DynamicIcon name={p.icon} size={30} /></span>
                    <p className="eyebrow lg:mt-5">{t("Section")} {String(i + 1).padStart(2, "0")}</p>
                  </div>
                </Reveal>
              )}
              <div>
                {p.image && <Reveal><p className="eyebrow">{t("Section")} {String(i + 1).padStart(2, "0")}</p></Reveal>}
                <Reveal delay={0.06}><h2 className="mt-1 font-display text-4xl font-bold text-deep md:text-[2.6rem]">{p.title}</h2></Reveal>
                <Reveal delay={0.1}><p className="mt-3 font-display text-2xl leading-snug text-mid">{p.summary}</p></Reveal>
                <Reveal delay={0.14}><p className="mt-4 font-serif text-xl leading-relaxed text-ink-mid">{p.body}</p></Reveal>
                {p.points.length > 0 && (
                  <ul className={cn("mt-6 grid gap-x-8 gap-y-3", p.points.length > 4 && "md:grid-cols-2")}>
                    {p.points.map((pt) => <li key={pt} className="flex gap-3 font-serif text-[1.08rem] leading-relaxed text-ink"><CheckCircle2 size={18} className="mt-1.5 shrink-0 text-gold" /> {pt}</li>)}
                  </ul>
                )}
              </div>
            </div>
          </section>
        ))
      ) : (
        <div className="mx-auto max-w-3xl px-6 py-24"><EmptyState title={t("Manifesto coming soon")} /></div>
      )}
      <section className="bg-deep py-16 text-center">
        <h2 className="font-display text-3xl text-white">{t("Help us deliver this agenda")}</h2>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <ButtonLink href="/membership" variant="gold" icon={<ArrowRight size={16} />}>{t("Become a member")}</ButtonLink>
          {file && <ButtonLink external href={file} variant="light" icon={<Download size={16} />}>{t("Download the manifesto (PDF)")}</ButtonLink>}
        </div>
      </section>
    </>
  );
}

/* ── Wings ──────────────────────────────────────────────────────── */
/* ── Publications ───────────────────────────────────────────────── */
function PubLink({ fileUrl }: { fileUrl?: string }) {
  const blob = useMediaUrl(fileUrl?.startsWith("media:") ? fileUrl : undefined);
  const href = blob ?? (isSafeUrl(fileUrl) ? fileUrl : undefined);
  if (!href) return <span className="font-sans text-xs text-ink-soft">{t("File coming soon")}</span>;
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 font-sans text-xs font-semibold uppercase tracking-wider text-gold hover:text-deep">
      {blob ? <Download size={13} /> : <ExternalLink size={13} />} {blob ? t("Download PDF") : t("Read issue")}
    </a>
  );
}
export function PublicationsView() {
  const pubs = usePublishedL("publications").slice().sort((a, b) => b.date.localeCompare(a.date));
  return (
    <>
      <PageHero eyebrow={t("Publications")} title={t("Newsletters, Reports & Documents")} text={t("Official publications of the party — monthly newsletters, policy papers and reports.")} image={IMG.hall} />
      <section className="bg-cream py-20 md:py-28">
        <div className="mx-auto max-w-7xl px-6">
          {pubs.length ? (
            <Stagger className="grid grid-cols-2 gap-6 md:grid-cols-3 lg:grid-cols-4">
              {pubs.map((p) => (
                <StaggerItem key={p.id}>
                  <article className="group">
                    <div className="relative aspect-[3/4] overflow-hidden rounded-sm border border-line bg-deep shadow-[var(--shadow-lift)] transition-transform duration-500 group-hover:-translate-y-1.5">
                      <MediaImg src={p.cover} alt="" className="h-full w-full object-cover opacity-55" />
                      <div className="absolute inset-0 flex flex-col justify-between bg-gradient-to-b from-deep/85 via-transparent to-deep p-5">
                        <div className="flex items-center gap-2 font-sans text-[0.6rem] font-bold uppercase tracking-[0.2em] text-gold-light"><FileText size={12} /> {p.title}</div>
                        <div>
                          <div className="mb-2 h-px w-10 bg-gold" />
                          <p className="font-display text-2xl font-bold leading-tight text-white">{p.edition}</p>
                        </div>
                      </div>
                    </div>
                    <p className="mt-3 font-sans text-xs text-ink-soft">{formatDate(p.date)}</p>
                    <p className="mt-1 line-clamp-2 font-serif text-[1.02rem] text-ink-mid">{p.description}</p>
                    <div className="mt-2"><PubLink fileUrl={p.fileUrl} /></div>
                  </article>
                </StaggerItem>
              ))}
            </Stagger>
          ) : <EmptyState title={t("No publications yet")} />}
        </div>
      </section>
    </>
  );
}

/* ── Constitution ───────────────────────────────────────────────── */
export function ConstitutionView() {
  const { constitution } = usePagesL();
  const blob = useMediaUrl(constitution.fileUrl?.startsWith("media:") ? constitution.fileUrl : undefined);
  const file = blob ?? (isSafeLink(constitution.fileUrl) ? constitution.fileUrl : undefined);
  return (
    <>
      <PageHero eyebrow={t("Party Constitution")} title={t("The Charter That Guides Us")} text={constitution.intro} image={EXTRA_IMG.badshahiGate}>
        {file && <ButtonLink external href={file} variant="gold" className="mt-8" icon={<Download size={16} />}>{t("Download full constitution")}</ButtonLink>}
      </PageHero>
      <section className="bg-white py-20 md:py-28">
        <div className="mx-auto grid max-w-6xl gap-12 px-6 lg:grid-cols-[240px_1fr]">
          <aside className="hidden lg:block">
            <nav aria-label={t("Articles")} className="sticky top-28 space-y-1 border-l-2 border-gold-pale pl-4">
              {constitution.articles.map((a, i) => <a key={i} href={`#article-${i + 1}`} className="block py-1 font-sans text-sm text-ink-mid hover:text-deep">{a.title.split("—")[0].trim()}</a>)}
            </nav>
          </aside>
          <div className="space-y-10">
            {constitution.articles.map((a, i) => (
              <Reveal key={i}>
                <article id={`article-${i + 1}`} className="scroll-mt-28 border-b border-line pb-10">
                  <div className="flex items-start gap-4">
                    <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full border-2 border-gold font-display text-lg text-deep">{i + 1}</span>
                    <div>
                      <h2 className="font-display text-2xl font-bold text-deep">{a.title}</h2>
                      <p className="mt-3 whitespace-pre-line font-serif text-xl leading-relaxed text-ink-mid">{a.text}</p>
                    </div>
                  </div>
                </article>
              </Reveal>
            ))}
            {!constitution.articles.length && <EmptyState title={t("Constitution text coming soon")} icon={<BookOpen size={22} />} />}
          </div>
        </div>
      </section>
    </>
  );
}

/* ── Talent Bank ────────────────────────────────────────────────── */
const EMPTY_T = { fullName: "", email: "", phone: "", city: "", profession: "", field: "", experience: "", qualification: "", profileUrl: "", contribution: "", website: "" };
export function TalentBankView() {
  const s = useSettingsL();
  const toast = useToast();
  const [f, setF] = useState(EMPTY_T);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [done, setDone] = useState(false);
  const bind = (k: keyof typeof EMPTY_T) => ({ value: f[k], error: errors[k] && t(errors[k]), onChange: (e: { target: { value: string } }) => setF((x) => ({ ...x, [k]: e.target.value })) });

  const [startedAt] = useState(() => Date.now());
  const [busy, setBusy] = useState(false);
  async function submit(e: FormEvent) {
    e.preventDefault();
    const { website, ...body } = f;
    const errs = validators.talent({ ...body, status: "new" });
    setErrors(errs);
    if (Object.keys(errs).length) return toast(t("Please fix the highlighted fields."), "error");
    setBusy(true);
    try {
      await api.post("/api/v1/talent", { ...body, website, startedAt });
      setErrors({});
      setDone(true);
      setF(EMPTY_T);
      toast(t("Thank you — your profile has been added to the Talent Bank."));
    } catch (err) {
      if (err instanceof ApiError) setErrors(err.fieldErrors);
      toast(err instanceof Error ? t(err.message) : t("Could not submit your profile."), "error");
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <PageHero eyebrow={t("Talent Bank")} title={t("Lend Your Skills to the Nation")} text={t("Doctors, engineers, lawyers, teachers, entrepreneurs, students — register your expertise and help shape policy and public service.")} image={EXTRA_IMG.street} />
      <section className="bg-geometric py-16 md:py-24">
        <div className="mx-auto grid max-w-6xl gap-8 px-4 sm:px-6 lg:grid-cols-[1fr_300px]">
          <div className="overflow-hidden rounded-md border border-line bg-white shadow-[0_4px_32px_rgba(10,61,31,.18)]">
            <div className="flex items-center gap-3 border-b-2 border-gold bg-deep px-7 py-4">
              <Lightbulb size={18} className="text-gold" />
              <h2 className="font-display text-xl text-white">{t("Register your profile")}</h2>
            </div>
            {done ? (
              <div className="p-10 text-center">
                <CheckCircle2 size={48} className="mx-auto text-[#1e8449]" />
                <p className="mt-4 font-display text-3xl text-deep">{t("Profile received")}</p>
                <p className="mt-2 font-serif text-lg text-ink-mid">{t("Our team will contact you when an opportunity matches your expertise.")}</p>
                <Button className="mt-6" variant="outline" onClick={() => setDone(false)}>{t("Register another profile")}</Button>
              </div>
            ) : (
              <form onSubmit={submit} noValidate className="grid gap-5 p-7 sm:grid-cols-2">
                <TextField label={t("Full name")} required autoComplete="name" {...bind("fullName")} />
                <TextField label={t("Email")} type="email" required autoComplete="email" {...bind("email")} />
                <TextField label={t("Mobile")} type="tel" required placeholder={t("03XX-XXXXXXX")} autoComplete="tel" {...bind("phone")} />
                <TextField label={t("City")} required {...bind("city")} />
                <TextField label={t("Profession / current role")} required placeholder={t("e.g. Software Engineer")} {...bind("profession")} />
                <SelectField label={t("Field of expertise")} required options={TALENT_FIELDS.map((x) => ({ value: x, label: t(x) }))} placeholder={t("— Select —")} {...bind("field")} />
                <SelectField label={t("Experience")} options={["Student", "0–2 years", "3–5 years", "6–10 years", "10+ years"].map((x) => ({ value: x, label: t(x) }))} placeholder={t("— Select —")} {...bind("experience")} />
                <TextField label={t("Highest qualification")} {...bind("qualification")} />
                <TextField className="sm:col-span-2" label={t("LinkedIn / portfolio link")} placeholder={t("https://…")} {...bind("profileUrl")} />
                <TextArea className="sm:col-span-2" label={t("How would you like to contribute?")} required rows={4} maxLength={1200} {...bind("contribution")} />
                <input type="text" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden value={f.website} onChange={(e) => setF((x) => ({ ...x, website: e.target.value }))} />
                <div className="sm:col-span-2"><Button type="submit" size="lg" className="w-full" loading={busy}>{t("Submit to Talent Bank")}</Button></div>
              </form>
            )}
          </div>
          <aside className="space-y-5">
            <div className="rounded-md border border-line bg-white p-6">
              <Users className="text-mid" />
              <h3 className="mt-3 font-display text-xl text-deep">{t("Why join?")}</h3>
              <ul className="mt-3 space-y-2 font-sans text-sm text-ink-mid">
                {["Contribute to policy working groups", "Volunteer your professional skills", "Mentor youth and students", "Be considered for party responsibilities"].map((x) => <li key={x} className="flex gap-2"><CheckCircle2 size={15} className="mt-0.5 shrink-0 text-gold" />{t(x)}</li>)}
              </ul>
            </div>
            <div className="rounded-md bg-deep p-6 font-sans text-sm text-gold-pale">
              <p className="eyebrow">{t("Questions?")}</p>
              <p className="mt-2 flex items-center gap-2"><Mail size={14} /> {s.contact.email}</p>
              <p className="mt-1 flex items-center gap-2"><MapPin size={14} /> {s.contact.address}</p>
              <Link href="/contact" className="mt-3 inline-block text-gold-light underline">{t("Contact us")}</Link>
            </div>
          </aside>
        </div>
      </section>
    </>
  );
}
