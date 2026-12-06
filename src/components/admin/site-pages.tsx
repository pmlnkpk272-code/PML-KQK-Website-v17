"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowDown, ArrowUp, Eye, EyeOff, ExternalLink, RotateCcw, Save, Plus, Trash2 } from "lucide-react";
import type { PageContent, SiteSettings } from "@/lib/data/types";
import { useHydrated, usePages, useSettings } from "@/lib/data/hooks";
import { saveSingleton } from "@/lib/data/repository";
import { seedSettings } from "@/lib/data/seed";
import { Card, IconBtn, Notice, PageHeader, StringListEditor, swap } from "./ui";
import { Button, SelectField, TextArea, TextField, Toggle } from "@/components/ui/primitives";
import { MediaInput } from "@/components/ui/media";
import { useConfirm, useToast } from "@/components/ui/feedback";
import { HeroSection } from "@/components/home/sections";
import { ICON_NAMES, DynamicIcon } from "@/components/icons/dynamic";
import { cn, isSafeUrl } from "@/lib/utils";
import { LangScope, localize } from "@/lib/i18n";
import { LangTabs, UrduFields, type UrduField } from "./urdu-fields";

/** Local editable copy of a singleton with dirty tracking. */
function useDraft<T>(source: T) {
  const hydrated = useHydrated();
  const [draft, setDraft] = useState<T>(source);
  const [dirty, setDirty] = useState(false);
  useEffect(() => {
    if (!dirty) setDraft(source);
  }, [source, dirty, hydrated]);
  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);
  const update = (fn: (d: T) => T) => {
    setDraft(fn);
    setDirty(true);
  };
  return { draft, update, dirty, reset: () => { setDraft(source); setDirty(false); }, clean: () => setDirty(false) };
}

function SaveBar({ dirty, onSave, onReset }: { dirty: boolean; onSave: () => void; onReset: () => void }) {
  return (
    <div className={cn("sticky top-14 z-20 -mx-4 mb-6 flex items-center justify-between gap-3 border-b px-4 py-3 backdrop-blur md:-mx-6 md:px-6 lg:-mx-8 lg:px-8", dirty ? "border-gold/50 bg-gold-pale/90" : "border-transparent bg-transparent")}>
      <p className="text-sm text-ink-mid">{dirty ? "You have unsaved changes — the preview shows them live." : "All changes saved."}</p>
      <div className="flex gap-2">
        <Button variant="outline" size="sm" disabled={!dirty} onClick={onReset} icon={<RotateCcw size={14} />}>Discard</Button>
        <Button size="sm" disabled={!dirty} onClick={onSave} icon={<Save size={14} />}>Save & publish</Button>
      </div>
    </div>
  );
}

const HEX = /^#[0-9a-f]{6}$/i;

/** Re-derive the palette on a subtree so previews reflect unsaved colors. */
function brandVars(primary: string, secondary: string) {
  const p = HEX.test(primary) ? primary : "#0a3d1f";
  const g = HEX.test(secondary) ? secondary : "#c8993a";
  return {
    "--green-deep": p,
    "--green-mid": `color-mix(in oklab, ${p} 78%, #3fae6a)`,
    "--green-light": `color-mix(in oklab, ${p} 62%, #4cc17a)`,
    "--gold": g,
    "--gold-light": `color-mix(in oklab, ${g} 70%, #fff3c4)`,
    "--gold-pale": `color-mix(in oklab, ${g} 22%, #fffaf0)`,
  } as React.CSSProperties;
}

/* ═══ WEBSITE SETTINGS ══════════════════════════════════════════ */
export function WebsiteSettingsAdmin() {
  const settings = useSettings();
  const toast = useToast();
  const { draft: s, update, dirty, reset, clean } = useDraft<SiteSettings>(settings);
  const [previewLang, setPreviewLang] = useState<"en" | "ur">("en");
  const set = <K extends keyof SiteSettings>(k: K, v: SiteSettings[K]) => update((d) => ({ ...d, [k]: v }));
  const setIn = <K extends "hero" | "contact" | "social" | "footer" | "colors" | "ticker" | "spotlight">(k: K, patch: Partial<SiteSettings[K]>) => update((d) => ({ ...d, [k]: { ...d[k], ...patch } }));

  function save() {
    const errs: string[] = [];
    if (s.siteName.trim().length < 3) errs.push("Website name is required.");
    if (!HEX.test(s.colors.primary) || !HEX.test(s.colors.secondary)) errs.push("Colors must be 6-digit hex values like #0a3d1f.");
    Object.entries(s.social).filter(([k]) => ["facebook", "x", "youtube", "whatsappChannel", "instagram"].includes(k)).forEach(([k, v]) => v && !isSafeUrl(v) && errs.push(`${k} link must start with https://`));
    if (s.contact.email && !/^\S+@\S+\.\S+$/.test(s.contact.email)) errs.push("Contact email is invalid.");
    if (errs.length) return toast(errs[0], "error");
    const res = saveSingleton("settings", s, "Website settings");
    if (!res.ok) return toast(res.message, "error");
    clean();
    toast("Website settings published");
  }

  return (
    <div>
      <PageHeader title="Website Settings" text="Brand identity, hero, colors, contact details, social links and footer. Every page reads these from one place." actions={<Link href="/" target="_blank"><Button variant="outline" icon={<ExternalLink size={14} />}>View site</Button></Link>} />
      <SaveBar dirty={dirty} onSave={save} onReset={reset} />
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
        <div className="space-y-6">
          <Card title="Identity">
            <div className="grid gap-4 sm:grid-cols-2">
              <TextField label="Website name" required value={s.siteName} onChange={(e) => set("siteName", e.target.value)} />
              <TextField label="Short name" value={s.shortName} onChange={(e) => set("shortName", e.target.value)} />
              <TextField label="Official slogan" value={s.slogan} onChange={(e) => set("slogan", e.target.value)} />
              <TextField label="Urdu tagline" value={s.urduTagline} onChange={(e) => set("urduTagline", e.target.value)} dir="rtl" />
              <MediaInput label="Logo" value={s.logo} onChange={(v) => set("logo", v)} aspect="aspect-square max-w-[140px]" hint="Square PNG/WEBP with transparency." />
              <MediaInput label="Favicon" value={s.favicon} onChange={(v) => set("favicon", v)} aspect="aspect-square max-w-[96px]" hint="Square image, 64×64 or larger." />
            </div>
          </Card>
          <Card title="Homepage hero">
            <div className="grid gap-4">
              <TextField label="Eyebrow label" value={s.hero.eyebrow} onChange={(e) => setIn("hero", { eyebrow: e.target.value })} />
              <div className="grid gap-4 sm:grid-cols-2">
                <TextField label="Heading" value={s.hero.heading} onChange={(e) => setIn("hero", { heading: e.target.value })} />
                <TextField label="Highlighted word(s)" value={s.hero.highlight} onChange={(e) => setIn("hero", { highlight: e.target.value })} hint="Shown in gold with an underline." />
              </div>
              <TextArea label="Description" rows={3} value={s.hero.description} onChange={(e) => setIn("hero", { description: e.target.value })} />
              <div className="grid gap-4 sm:grid-cols-2">
                <TextField label="Primary button" value={s.hero.ctaPrimary} onChange={(e) => setIn("hero", { ctaPrimary: e.target.value })} />
                <TextField label="Secondary button" value={s.hero.ctaSecondary} onChange={(e) => setIn("hero", { ctaSecondary: e.target.value })} />
              </div>
              <MediaInput label="Hero background photograph" value={s.hero.background} onChange={(v) => setIn("hero", { background: v })} hint="Use one strong, dark-toned landscape image (min 1920px wide)." />
            </div>
          </Card>
          <Card title="News ticker">
            <div className="grid gap-4 sm:grid-cols-2">
              <TextField label="Ticker label" value={s.ticker.label} onChange={(e) => setIn("ticker", { label: e.target.value })} />
              <SelectField label="Headlines shown" value={s.ticker.source} onChange={(e) => setIn("ticker", { source: e.target.value as "latest" | "featured" })} options={[{ value: "latest", label: "Latest published news" }, { value: "featured", label: "Featured news only" }]} />
            </div>
            <p className="mt-2 text-xs text-ink-soft">Show or hide the ticker in Homepage Sections.</p>
          </Card>
          <Card title="Party banner (below the hero)">
            <div className="grid gap-4">
              <MediaInput label="Banner image" value={s.banner?.image ?? ""} onChange={(v) => update((d) => ({ ...d, banner: { caption: d.banner?.caption ?? "", image: v } }))} hint="Wide 16:9 artwork works best." />
              <TextField label="Caption" value={s.banner?.caption ?? ""} onChange={(e) => update((d) => ({ ...d, banner: { image: d.banner?.image ?? "", caption: e.target.value } }))} />
            </div>
          </Card>
          <Card title="Featured initiative (homepage spotlight)">
            <div className="grid gap-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <TextField label="Eyebrow" value={s.spotlight.eyebrow} onChange={(e) => setIn("spotlight", { eyebrow: e.target.value })} />
                <TextField label="Title" value={s.spotlight.title} onChange={(e) => setIn("spotlight", { title: e.target.value })} />
              </div>
              <TextArea label="Text" rows={3} value={s.spotlight.text} onChange={(e) => setIn("spotlight", { text: e.target.value })} />
              <div className="grid gap-4 sm:grid-cols-2">
                <TextField label="Button label" value={s.spotlight.linkLabel} onChange={(e) => setIn("spotlight", { linkLabel: e.target.value })} />
                <TextField label="Button link" value={s.spotlight.linkHref} onChange={(e) => setIn("spotlight", { linkHref: e.target.value })} hint="e.g. /manifesto or https://…" />
              </div>
              <MediaInput label="Image" value={s.spotlight.image} onChange={(v) => setIn("spotlight", { image: v })} />
              <SelectField label="Image display" value={s.spotlight.fit ?? "cover"} onChange={(e) => setIn("spotlight", { fit: e.target.value as "cover" | "contain" })} options={[{ value: "cover", label: "Fill the panel (photos)" }, { value: "contain", label: "Show whole image on white (logos, emblems)" }]} />
            </div>
          </Card>
          <Card title="Brand colors" actions={<Button size="sm" variant="ghost" icon={<RotateCcw size={13} />} onClick={() => setIn("colors", seedSettings.colors)}>Restore original</Button>}>
            <div className="grid gap-4 sm:grid-cols-2">
              {(["primary", "secondary"] as const).map((k) => (
                <div key={k} className="flex items-end gap-3">
                  <input type="color" aria-label={`${k} color`} value={HEX.test(s.colors[k]) ? s.colors[k] : "#000000"} onChange={(e) => setIn("colors", { [k]: e.target.value })} className="h-11 w-14 cursor-pointer rounded border border-line bg-white p-1" />
                  <TextField className="flex-1" label={k === "primary" ? "Primary (deep green)" : "Secondary (gold)"} value={s.colors[k]} onChange={(e) => setIn("colors", { [k]: e.target.value })} />
                </div>
              ))}
            </div>
            <div className="mt-4 flex overflow-hidden rounded border border-line">
              {[s.colors.primary, `color-mix(in oklab, ${s.colors.primary} 78%, #3fae6a)`, s.colors.secondary, `color-mix(in oklab, ${s.colors.secondary} 22%, #fffaf0)`, "#faf7f0"].map((c, i) => <span key={i} className="h-9 flex-1" style={{ background: c }} />)}
            </div>
            <p className="mt-2 text-xs text-ink-soft">Lighter tints are derived automatically. Originals from the membership form: #0a3d1f / #c8993a.</p>
          </Card>
          <Card title={<span>Urdu version <span className="font-urdu text-gold">· اردو</span></span>}>
            <UrduFields record={s} onChange={(next) => update(() => next)} columns={2} fields={SETTINGS_UR_FIELDS} />
          </Card>
          <Card title="Contact information">
            <div className="grid gap-4 sm:grid-cols-2">
              <TextField label="Phone" value={s.contact.phone} onChange={(e) => setIn("contact", { phone: e.target.value })} />
              <TextField label="Email" type="email" value={s.contact.email} onChange={(e) => setIn("contact", { email: e.target.value })} />
              <TextField label="More phone numbers" value={(s.contact.otherPhones ?? []).join(", ")} onChange={(e) => setIn("contact", { otherPhones: e.target.value.split(",").map((x) => x.trim()).filter(Boolean) })} hint="Separate with commas." />
              <TextField label="More email addresses" value={(s.contact.otherEmails ?? []).join(", ")} onChange={(e) => setIn("contact", { otherEmails: e.target.value.split(",").map((x) => x.trim()).filter(Boolean) })} hint="Separate with commas." />
              <TextField className="sm:col-span-2" label="Address" value={s.contact.address} onChange={(e) => setIn("contact", { address: e.target.value })} />
              <TextField label="Office hours" value={s.contact.officeHours} onChange={(e) => setIn("contact", { officeHours: e.target.value })} />
              <TextField label="Map location query" value={s.contact.mapQuery} onChange={(e) => setIn("contact", { mapQuery: e.target.value })} />
            </div>
          </Card>
          <Card title="Social links">
            <div className="grid gap-4 sm:grid-cols-2">
              <TextField label="Facebook page" value={s.social.facebook} onChange={(e) => setIn("social", { facebook: e.target.value })} />
              <TextField label="X profile" value={s.social.x} onChange={(e) => setIn("social", { x: e.target.value })} />
              <TextField label="YouTube channel" value={s.social.youtube} onChange={(e) => setIn("social", { youtube: e.target.value })} />
              <TextField label="WhatsApp Channel link" value={s.social.whatsappChannel} onChange={(e) => setIn("social", { whatsappChannel: e.target.value })} />
              <TextField label="Instagram" value={s.social.instagram ?? ""} onChange={(e) => setIn("social", { instagram: e.target.value })} />
              <TextField label="Instagram handle" value={s.social.instagramHandle ?? ""} onChange={(e) => setIn("social", { instagramHandle: e.target.value })} placeholder="@handle" />
              <TextField label="YouTube handle" value={s.social.youtubeHandle ?? ""} onChange={(e) => setIn("social", { youtubeHandle: e.target.value })} placeholder="@handle" />
              <TextField label="WhatsApp channel name" value={s.social.whatsappName ?? ""} onChange={(e) => setIn("social", { whatsappName: e.target.value })} />
              <TextField label="Facebook page name" value={s.social.facebookName ?? ""} onChange={(e) => setIn("social", { facebookName: e.target.value })} />
              <TextField label="X handle" value={s.social.xHandle ?? ""} onChange={(e) => setIn("social", { xHandle: e.target.value })} placeholder="@handle" />
              <TextArea className="sm:col-span-2" label="Social media intro" rows={2} value={s.social.intro ?? ""} onChange={(e) => setIn("social", { intro: e.target.value })} />
            </div>
            <p className="mt-3 font-sans text-xs text-[var(--a-muted)]">Leave a link empty to hide that platform everywhere on the site.</p>
          </Card>
          <Card title="Footer">
            <div className="grid gap-4">
              <TextArea label="About text" rows={3} value={s.footer.about} onChange={(e) => setIn("footer", { about: e.target.value })} />
              <TextField label="Copyright line" value={s.footer.copyright} onChange={(e) => setIn("footer", { copyright: e.target.value })} hint="The current year is added automatically." />
            </div>
          </Card>
        </div>
        <div>
          <div className="xl:sticky xl:top-32">
            <div className="mb-2 flex items-center justify-between gap-3">
              <p className="flex items-center gap-2 text-[0.7rem] font-semibold uppercase tracking-[0.18em] text-[var(--a-muted)]"><Eye size={13} /> Live hero preview</p>
              <LangTabs value={previewLang} onChange={setPreviewLang} />
            </div>
            <div className="overflow-hidden rounded-lg border border-[var(--a-border)] shadow-lg" style={brandVars(s.colors.primary, s.colors.secondary)}>
              {previewLang === "ur" ? (
                <LangScope lang="ur">
                  {(() => { const u = localize(s, "ur"); return <HeroSection key={`ur|${u.hero.heading}|${u.hero.highlight}`} hero={u.hero} siteName={u.siteName} slogan={u.slogan} preview />; })()}
                </LangScope>
              ) : (
                <HeroSection key={`${s.hero.heading}|${s.hero.highlight}`} hero={s.hero} siteName={s.siteName} slogan={s.slogan} preview />
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

const SETTINGS_UR_FIELDS: UrduField[] = [
  { path: "siteName", label: "Website name" },
  { path: "shortName", label: "Short name" },
  { path: "slogan", label: "Slogan" },
  { path: "hero.eyebrow", label: "Hero eyebrow" },
  { path: "hero.heading", label: "Hero heading" },
  { path: "hero.highlight", label: "Hero highlighted words" },
  { path: "hero.description", label: "Hero description", multiline: true },
  { path: "hero.ctaPrimary", label: "Primary button" },
  { path: "hero.ctaSecondary", label: "Secondary button" },
  { path: "ticker.label", label: "Ticker label" },
  { path: "banner.caption", label: "Banner caption" },
  { path: "spotlight.eyebrow", label: "Spotlight eyebrow" },
  { path: "spotlight.title", label: "Spotlight title" },
  { path: "spotlight.text", label: "Spotlight text", multiline: true },
  { path: "spotlight.linkLabel", label: "Spotlight button" },
  { path: "social.intro", label: "Social media intro", multiline: true },
  { path: "contact.address", label: "Address" },
  { path: "contact.officeHours", label: "Office hours" },
  { path: "footer.about", label: "Footer about text", multiline: true },
  { path: "footer.copyright", label: "Copyright line" },
];

/* ═══ HOMEPAGE SECTIONS ═════════════════════════════════════════ */
export function HomepageAdmin() {
  const settings = useSettings();
  const toast = useToast();
  const { draft, update, dirty, reset, clean } = useDraft(settings);
  const sections = draft.homeSections;
  const setSections = (next: typeof sections) => update((d) => ({ ...d, homeSections: next }));
  const save = () => {
    const res = saveSingleton("settings", draft, "Homepage sections");
    if (!res.ok) return toast(res.message, "error");
    clean();
    toast("Homepage layout published");
  };
  const hero = sections.find((x) => x.id === "hero")!;
  const rest = sections.filter((x) => x.id !== "hero");

  return (
    <div>
      <PageHeader title="Homepage Sections" text="Show, hide and reorder the sections of the public homepage. The hero always stays at the top." actions={<Link href="/" target="_blank"><Button variant="outline" icon={<ExternalLink size={14} />}>Preview homepage</Button></Link>} />
      <SaveBar dirty={dirty} onSave={save} onReset={reset} />
      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        <Card title="Section order">
          <ul className="space-y-2">
            <li className="flex items-center gap-3 rounded-md border border-gold/50 bg-gold-pale/40 px-4 py-3">
              <span className="w-6 text-center font-display text-gold">★</span>
              <span className="flex-1 font-semibold text-deep">{hero.label} <span className="text-xs font-normal text-ink-soft">(pinned to top · edit in Website Settings)</span></span>
              <Toggle checked={hero.visible} onChange={(v) => setSections(sections.map((x) => (x.id === "hero" ? { ...x, visible: v } : x)))} label="Show hero" />
            </li>
            {rest.map((sec, i) => (
              <li key={sec.id} className={cn("flex items-center gap-3 rounded-md border px-4 py-3 transition", sec.visible ? "border-[var(--a-border)] bg-[var(--a-surface)]" : "border-dashed border-[var(--a-border)] opacity-60")}>
                <span className="w-6 text-center font-display text-gold">{i + 1}</span>
                <span className="flex-1 font-semibold">{sec.label}</span>
                {sec.visible ? <Eye size={15} className="text-mid" /> : <EyeOff size={15} />}
                <Toggle checked={sec.visible} onChange={(v) => setSections([hero, ...rest.map((x) => (x.id === sec.id ? { ...x, visible: v } : x))])} label={`Show ${sec.label}`} />
                <IconBtn label="Move up" disabled={i === 0} onClick={() => setSections([hero, ...swap(rest, i, i - 1)])}><ArrowUp size={14} /></IconBtn>
                <IconBtn label="Move down" disabled={i === rest.length - 1} onClick={() => setSections([hero, ...swap(rest, i, i + 1)])}><ArrowDown size={14} /></IconBtn>
              </li>
            ))}
          </ul>
        </Card>
        <div className="space-y-4">
          <Notice>Section content comes from its own module: Leadership (featured leaders), About & Vision, History, News (published), Media (featured), Social Media. Edit content there — the homepage updates automatically.</Notice>
          <Card title="Shortcuts">
            <div className="grid gap-2 text-sm">
              {[["Hero content", "/PML!@dm!n73/website"], ["Leaders", "/PML!@dm!n73/leaders"], ["About & Vision copy", "/PML!@dm!n73/pages"], ["History", "/PML!@dm!n73/history"], ["News", "/PML!@dm!n73/news"], ["Media", "/PML!@dm!n73/media"], ["Social posts", "/PML!@dm!n73/social"]].map(([l, h]) => (
                <Link key={h} href={h} className="rounded border border-[var(--a-border)] px-3 py-2 hover:border-gold">{l} →</Link>
              ))}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}

function pagesUrFields(p: PageContent): UrduField[] {
  return [
    { path: "about.heading", label: "About — heading" },
    { path: "about.intro", label: "About — introduction", multiline: true },
    { path: "about.purpose", label: "About — purpose", multiline: true },
    { path: "about.identity", label: "About — identity", multiline: true },
    { path: "about.body", label: "About — body", multiline: true },
    ...p.about.stats.map((_, i): UrduField => ({ path: `about.stats.${i}.label`, label: `Key figure ${i + 1} label` })),
    { path: "vision.vision", label: "Vision", multiline: true },
    { path: "vision.mission", label: "Mission", multiline: true },
    { path: "vision.ideology", label: "Ideology", multiline: true },
    { path: "vision.principles", label: "Core principles (one per line)", list: true },
    { path: "vision.values", label: "Values (one per line)", list: true },
    ...p.vision.objectives.flatMap((_, i): UrduField[] => [
      { path: `vision.objectives.${i}.title`, label: `Objective ${i + 1} — title` },
      { path: `vision.objectives.${i}.text`, label: `Objective ${i + 1} — text`, multiline: true },
    ]),
    ...p.heritage.flatMap((_, i): UrduField[] => [
      { path: `heritage.${i}.name`, label: `Heritage ${i + 1} — name` },
      { path: `heritage.${i}.title`, label: `Heritage ${i + 1} — title` },
      ...(p.heritage[i].tagline ? [{ path: `heritage.${i}.tagline`, label: `Heritage ${i + 1} — tagline` } as UrduField] : []),
      { path: `heritage.${i}.years`, label: `Heritage ${i + 1} — years` },
      { path: `heritage.${i}.text`, label: `Heritage ${i + 1} — biography`, multiline: true },
      ...(p.heritage[i].details ?? []).map((_, k): UrduField => ({ path: `heritage.${i}.details.${k}`, label: `Heritage ${i + 1} — timeline ${k + 1}`, multiline: true })),
      ...(p.heritage[i].closing ? [{ path: `heritage.${i}.closing`, label: `Heritage ${i + 1} — closing`, multiline: true } as UrduField] : []),
    ]),
    { path: "keyRole.eyebrow", label: "Key role — eyebrow" },
    { path: "keyRole.title", label: "Key role — title" },
    { path: "keyRole.subtitle", label: "Key role — subtitle", multiline: true },
    ...(p.keyRole?.items ?? []).flatMap((_, i): UrduField[] => [
      { path: `keyRole.items.${i}.year`, label: `Key role ${i + 1} — year` },
      { path: `keyRole.items.${i}.label`, label: `Key role ${i + 1} — heading` },
      { path: `keyRole.items.${i}.text`, label: `Key role ${i + 1} — text`, multiline: true },
    ]),
    { path: "constitution.intro", label: "Constitution — introduction", multiline: true },
    ...p.constitution.articles.flatMap((_, i): UrduField[] => [
      { path: `constitution.articles.${i}.title`, label: `Article ${i + 1} — title` },
      { path: `constitution.articles.${i}.text`, label: `Article ${i + 1} — text`, multiline: true },
    ]),
  ];
}

/* ═══ ABOUT & VISION COPY ═══════════════════════════════════════ */
export function PagesAdmin() {
  const pages = usePages();
  const toast = useToast();
  const confirm = useConfirm();
  const { draft: p, update, dirty, reset, clean } = useDraft<PageContent>(pages);
  const setAbout = (patch: Partial<PageContent["about"]>) => update((d) => ({ ...d, about: { ...d.about, ...patch } }));
  const setVision = (patch: Partial<PageContent["vision"]>) => update((d) => ({ ...d, vision: { ...d.vision, ...patch } }));
  const setHeritage = (heritage: PageContent["heritage"]) => update((d) => ({ ...d, heritage }));
  const setConst = (patch: Partial<PageContent["constitution"]>) => update((d) => ({ ...d, constitution: { ...d.constitution, ...patch } }));
  const save = () => {
    if (p.about.intro.trim().length < 10 || p.vision.vision.trim().length < 10) return toast("About intro and Vision statement are required.", "error");
    const res = saveSingleton("pages", { ...p, vision: { ...p.vision, principles: p.vision.principles.filter(Boolean), values: p.vision.values.filter(Boolean) } }, "About & Vision pages");
    if (!res.ok) return toast(res.message, "error");
    clean();
    toast("About & Vision pages published");
  };

  return (
    <div>
      <PageHeader title="About, Heritage & Constitution" text="Copy for About Us, Vision & Mission, the historic leaders (Heritage) and the Party Constitution." actions={<><Link href="/about" target="_blank"><Button variant="outline" size="sm" icon={<ExternalLink size={13} />}>About page</Button></Link><Link href="/vision" target="_blank"><Button variant="outline" size="sm" icon={<ExternalLink size={13} />}>Vision page</Button></Link></>} />
      <SaveBar dirty={dirty} onSave={save} onReset={reset} />
      <div className="grid gap-6 xl:grid-cols-2">
        <Card title="About Us">
          <div className="grid gap-4">
            <TextField label="Heading" value={p.about.heading} onChange={(e) => setAbout({ heading: e.target.value })} />
            <TextArea label="Introduction" rows={3} value={p.about.intro} onChange={(e) => setAbout({ intro: e.target.value })} />
            <TextArea label="Purpose" rows={3} value={p.about.purpose} onChange={(e) => setAbout({ purpose: e.target.value })} />
            <TextArea label="Identity" rows={3} value={p.about.identity} onChange={(e) => setAbout({ identity: e.target.value })} />
            <TextArea label="Body (separate paragraphs with a blank line)" rows={6} value={p.about.body} onChange={(e) => setAbout({ body: e.target.value })} />
            <MediaInput label="Image" value={p.about.image} onChange={(v) => setAbout({ image: v })} />
            <div>
              <span className="label">Key figures</span>
              <div className="mt-2 space-y-2">
                {p.about.stats.map((st, i) => (
                  <div key={i} className="flex gap-2">
                    <input className="input !w-28 !py-1.5" aria-label="Value" value={st.value} onChange={(e) => setAbout({ stats: p.about.stats.map((x, j) => (j === i ? { ...x, value: e.target.value } : x)) })} />
                    <input className="input !py-1.5" aria-label="Label" value={st.label} onChange={(e) => setAbout({ stats: p.about.stats.map((x, j) => (j === i ? { ...x, label: e.target.value } : x)) })} />
                    <IconBtn label="Remove" danger onClick={() => setAbout({ stats: p.about.stats.filter((_, j) => j !== i) })}><Trash2 size={14} /></IconBtn>
                  </div>
                ))}
                <button type="button" onClick={() => setAbout({ stats: [...p.about.stats, { value: "", label: "" }] })} className="inline-flex items-center gap-1 rounded border border-dashed border-line px-3 py-1.5 text-xs"><Plus size={13} /> Add figure</button>
              </div>
            </div>
          </div>
        </Card>
        <Card title="Vision & Mission">
          <div className="grid gap-4">
            <TextArea label="Vision" rows={3} value={p.vision.vision} onChange={(e) => setVision({ vision: e.target.value })} />
            <TextArea label="Mission" rows={3} value={p.vision.mission} onChange={(e) => setVision({ mission: e.target.value })} />
            <TextArea label="Ideology" rows={4} value={p.vision.ideology} onChange={(e) => setVision({ ideology: e.target.value })} />
            <StringListEditor label="Core principles" items={p.vision.principles} onChange={(principles) => setVision({ principles })} />
            <StringListEditor label="Values" items={p.vision.values} onChange={(values) => setVision({ values })} />
            <MediaInput label="Page hero image" value={p.vision.image} onChange={(v) => setVision({ image: v })} />
            <div>
              <span className="label">Public welfare objectives</span>
              <div className="mt-2 space-y-3">
                {p.vision.objectives.map((o, i) => (
                  <div key={i} className="rounded-md border border-[var(--a-border)] p-3">
                    <div className="flex gap-2">
                      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-deep text-gold-light"><DynamicIcon name={o.icon} size={18} /></span>
                      <input className="input !py-1.5" aria-label="Objective title" value={o.title} onChange={(e) => setVision({ objectives: p.vision.objectives.map((x, j) => (j === i ? { ...x, title: e.target.value } : x)) })} />
                      <SelectField aria-label="Icon" options={ICON_NAMES} value={o.icon} onChange={(e) => setVision({ objectives: p.vision.objectives.map((x, j) => (j === i ? { ...x, icon: e.target.value } : x)) })} />
                      <IconBtn label="Remove objective" danger onClick={async () => { if (await confirm({ title: "Remove this objective?", danger: true, confirmLabel: "Remove" })) setVision({ objectives: p.vision.objectives.filter((_, j) => j !== i) }); }}><Trash2 size={14} /></IconBtn>
                    </div>
                    <textarea className="input mt-2" rows={2} aria-label="Objective text" value={o.text} onChange={(e) => setVision({ objectives: p.vision.objectives.map((x, j) => (j === i ? { ...x, text: e.target.value } : x)) })} />
                  </div>
                ))}
                <button type="button" onClick={() => setVision({ objectives: [...p.vision.objectives, { title: "New objective", text: "", icon: "Sparkles" }] })} className="inline-flex items-center gap-1 rounded border border-dashed border-line px-3 py-1.5 text-xs"><Plus size={13} /> Add objective</button>
              </div>
            </div>
          </div>
        </Card>
        <Card title={<span>Urdu version <span className="font-urdu text-gold">· اردو</span></span>} className="xl:col-span-2" actions={<Link href="/about" target="_blank" className="text-xs font-semibold text-gold hover:underline">Switch the website to اردو to check</Link>}>
          <UrduFields record={p} onChange={(next) => update(() => next)} columns={2} fields={pagesUrFields(p)} />
        </Card>
        <Card title="Heritage — historic leaders" className="xl:col-span-2" actions={<Link href="/history" target="_blank" className="text-xs font-semibold text-gold hover:underline">View History page</Link>}>
          <p className="mb-4 text-xs text-ink-soft">Shown on the History page and the homepage Historical Journey section, in this order. Upload portraits you have the right to use.</p>
          <div className="grid gap-4 lg:grid-cols-2">
            {p.heritage.map((h, i) => (
              <div key={i} className="rounded-md border border-[var(--a-border)] p-4">
                <div className="flex gap-4">
                  <div className="w-28 shrink-0"><MediaInput label="Portrait" value={h.photo} onChange={(v) => setHeritage(p.heritage.map((x, j) => (j === i ? { ...x, photo: v } : x)))} aspect="aspect-[3/4]" /></div>
                  <div className="grid flex-1 gap-3">
                    <TextField label="Name" value={h.name} onChange={(e) => setHeritage(p.heritage.map((x, j) => (j === i ? { ...x, name: e.target.value } : x)))} />
                    <TextField label="Title / role" value={h.title} onChange={(e) => setHeritage(p.heritage.map((x, j) => (j === i ? { ...x, title: e.target.value } : x)))} />
                    <TextField label="Years" value={h.years} onChange={(e) => setHeritage(p.heritage.map((x, j) => (j === i ? { ...x, years: e.target.value } : x)))} />
                    <TextField label="Tagline (optional)" value={h.tagline ?? ""} onChange={(e) => setHeritage(p.heritage.map((x, j) => (j === i ? { ...x, tagline: e.target.value } : x)))} />
                  </div>
                </div>
                <TextArea className="mt-3" label="Biography (leave a blank line between paragraphs)" rows={5} value={h.text} onChange={(e) => setHeritage(p.heritage.map((x, j) => (j === i ? { ...x, text: e.target.value } : x)))} />
                <TextArea className="mt-3" label="Timeline (optional — one point per line, e.g. “1947 (Gilgit-Baltistan): Facilitated…”)" rows={4} value={(h.details ?? []).join("\n")} onChange={(e) => setHeritage(p.heritage.map((x, j) => (j === i ? { ...x, details: e.target.value.split("\n").filter((l) => l.trim()) } : x)))} />
                <TextArea className="mt-3" label="Closing paragraph (optional)" rows={2} value={h.closing ?? ""} onChange={(e) => setHeritage(p.heritage.map((x, j) => (j === i ? { ...x, closing: e.target.value } : x)))} />
                <div className="mt-3 flex gap-1.5">
                  <IconBtn label="Move up" disabled={i === 0} onClick={() => setHeritage(swap(p.heritage, i, i - 1))}><ArrowUp size={14} /></IconBtn>
                  <IconBtn label="Move down" disabled={i === p.heritage.length - 1} onClick={() => setHeritage(swap(p.heritage, i, i + 1))}><ArrowDown size={14} /></IconBtn>
                  <IconBtn label="Remove leader" danger onClick={async () => { if (await confirm({ title: `Remove ${h.name}?`, danger: true, confirmLabel: "Remove" })) setHeritage(p.heritage.filter((_, j) => j !== i)); }}><Trash2 size={14} /></IconBtn>
                </div>
              </div>
            ))}
          </div>
          <button type="button" onClick={() => setHeritage([...p.heritage, { name: "", title: "", years: "", text: "", photo: "" }])} className="mt-4 inline-flex items-center gap-1 rounded border border-dashed border-line px-3 py-1.5 text-xs"><Plus size={13} /> Add historic leader</button>
        </Card>
        <Card title="PML Qayyum — Major Key Role (home page & History)" className="xl:col-span-2" actions={<Link href="/#key-role" target="_blank" className="text-xs font-semibold text-gold hover:underline">View on home page</Link>}>
          {(() => {
            const kr = p.keyRole ?? { eyebrow: "", title: "", subtitle: "", items: [] };
            const setKr = (patch: Partial<typeof kr>) => update((d) => ({ ...d, keyRole: { ...kr, ...(d.keyRole ?? {}), ...patch } }));
            const setItem = (i: number, patch: Partial<(typeof kr.items)[number]>) => setKr({ items: kr.items.map((x, j) => (j === i ? { ...x, ...patch } : x)) });
            return (
              <div className="grid gap-4">
                <div className="grid gap-3 md:grid-cols-2">
                  <TextField label="Eyebrow" value={kr.eyebrow} onChange={(e) => setKr({ eyebrow: e.target.value })} />
                  <TextField label="Title" value={kr.title} onChange={(e) => setKr({ title: e.target.value })} />
                </div>
                <TextArea label="Subtitle" rows={2} value={kr.subtitle} onChange={(e) => setKr({ subtitle: e.target.value })} />
                {kr.items.map((it, i) => (
                  <div key={i} className="rounded-md border border-[var(--a-border)] p-4">
                    <div className="grid gap-3 md:grid-cols-[120px_1fr_180px]">
                      <TextField label="Year" value={it.year} onChange={(e) => setItem(i, { year: e.target.value })} />
                      <TextField label="Heading" value={it.label} onChange={(e) => setItem(i, { label: e.target.value })} />
                      <SelectField label="Icon" options={ICON_NAMES.map((n) => ({ value: n, label: n }))} value={it.icon} onChange={(e) => setItem(i, { icon: e.target.value })} />
                    </div>
                    <TextArea className="mt-3" label="Text" rows={3} value={it.text} onChange={(e) => setItem(i, { text: e.target.value })} />
                    <div className="mt-3 flex gap-1.5">
                      <IconBtn label="Move up" disabled={i === 0} onClick={() => setKr({ items: swap(kr.items, i, i - 1) })}><ArrowUp size={14} /></IconBtn>
                      <IconBtn label="Move down" disabled={i === kr.items.length - 1} onClick={() => setKr({ items: swap(kr.items, i, i + 1) })}><ArrowDown size={14} /></IconBtn>
                      <IconBtn label="Remove milestone" danger onClick={() => setKr({ items: kr.items.filter((_, j) => j !== i) })}><Trash2 size={14} /></IconBtn>
                    </div>
                  </div>
                ))}
                <div><Button variant="outline" size="sm" onClick={() => setKr({ items: [...kr.items, { year: "", label: "", text: "", icon: "Landmark" }] })}>Add milestone</Button></div>
              </div>
            );
          })()}
        </Card>
        <Card title="Party Manifesto (PDF)" className="xl:col-span-2" actions={<Link href="/manifesto" target="_blank" className="text-xs font-semibold text-gold hover:underline">View page</Link>}>
          <MediaInput label="Full manifesto (PDF)" kind="file" value={p.manifesto?.fileUrl ?? ""} onChange={(v) => update((d) => ({ ...d, manifesto: { fileUrl: v } }))} aspect="h-24" hint="The manifesto sections themselves are edited in Admin → Manifesto." />
        </Card>
        <Card title="Party Constitution" className="xl:col-span-2" actions={<Link href="/constitution" target="_blank" className="text-xs font-semibold text-gold hover:underline">View page</Link>}>
          <div className="grid gap-4">
            <TextArea label="Introduction" rows={2} value={p.constitution.intro} onChange={(e) => setConst({ intro: e.target.value })} />
            <MediaInput label="Full constitution (PDF)" kind="file" value={p.constitution.fileUrl} onChange={(v) => setConst({ fileUrl: v })} aspect="h-24" />
            {p.constitution.articles.map((a, i) => (
              <div key={i} className="rounded-md border border-[var(--a-border)] p-3">
                <div className="flex gap-2">
                  <input className="input !py-1.5" aria-label="Article title" value={a.title} onChange={(e) => setConst({ articles: p.constitution.articles.map((x, j) => (j === i ? { ...x, title: e.target.value } : x)) })} />
                  <IconBtn label="Move up" disabled={i === 0} onClick={() => setConst({ articles: swap(p.constitution.articles, i, i - 1) })}><ArrowUp size={14} /></IconBtn>
                  <IconBtn label="Move down" disabled={i === p.constitution.articles.length - 1} onClick={() => setConst({ articles: swap(p.constitution.articles, i, i + 1) })}><ArrowDown size={14} /></IconBtn>
                  <IconBtn label="Remove article" danger onClick={() => setConst({ articles: p.constitution.articles.filter((_, j) => j !== i) })}><Trash2 size={14} /></IconBtn>
                </div>
                <textarea className="input mt-2" rows={3} aria-label="Article text" value={a.text} onChange={(e) => setConst({ articles: p.constitution.articles.map((x, j) => (j === i ? { ...x, text: e.target.value } : x)) })} />
              </div>
            ))}
            <button type="button" onClick={() => setConst({ articles: [...p.constitution.articles, { title: `Article ${p.constitution.articles.length + 1} — `, text: "" }] })} className="inline-flex w-fit items-center gap-1 rounded border border-dashed border-line px-3 py-1.5 text-xs"><Plus size={13} /> Add article</button>
          </div>
        </Card>
      </div>
    </div>
  );
}
