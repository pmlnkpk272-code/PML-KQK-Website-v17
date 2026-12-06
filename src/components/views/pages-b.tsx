"use client";

import { api, ApiError } from "@/lib/api/client";
import { validators } from "@/lib/data/validation";

import { t } from "@/lib/i18n";
import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";
import { useMemo, useState, type FormEvent } from "react";
import { ArrowLeft, CalendarDays, Clock, Mail, MapPin, Phone, Search, Send, Share2, Tag, User } from "lucide-react";
import type { MediaItem, NewsCategory, SocialPlatform } from "@/lib/data/types";
import { NEWS_CATEGORIES } from "@/lib/data/types";
import { useHydrated, usePublishedL, useSettingsL } from "@/lib/data/hooks";
import { PageHero, NewsCard, MediaTile, ArticleBody, categoryLabel, SectionHeading } from "@/components/site/blocks";
import { Lightbox } from "@/components/site/lightbox";
import { SocialPostPreview, PlatformHeader, WhatsappPreview, PlatformCta, SOCIAL_ORDER, socialUrl, socialHandle } from "@/components/site/social";
import { SocialLinks } from "@/components/site/chrome";
import { Reveal, Stagger, StaggerItem } from "@/components/ui/motion";
import { Button, ButtonLink, EmptyState, Pagination, Skeleton, TextArea, TextField } from "@/components/ui/primitives";
import { MediaImg } from "@/components/ui/media";
import { useToast } from "@/components/ui/feedback";
import { PLATFORM_META } from "@/components/icons/brand";
import { IMG } from "@/lib/data/seed";
import { cn, formatDate, isSafeUrl } from "@/lib/utils";

/* ── News listing ───────────────────────────────────────────────── */
const PER_PAGE = 6;
export function NewsView() {
  const all = usePublishedL("news");
  const params = useSearchParams();
  const initialCat = params.get("category");
  const [q, setQ] = useState("");
  const [cat, setCat] = useState<NewsCategory | "all">(NEWS_CATEGORIES.some((c) => c.value === initialCat) ? (initialCat as NewsCategory) : "all");
  const [tag, setTag] = useState<string | null>(null);
  const [page, setPage] = useState(1);

  const sorted = useMemo(() => all.slice().sort((a, b) => b.publishedAt.localeCompare(a.publishedAt)), [all]);
  const tags = useMemo(() => Array.from(new Set(sorted.flatMap((n) => n.tags))).slice(0, 14), [sorted]);
  const filtered = useMemo(() => {
    const term = q.trim().toLowerCase();
    return sorted.filter(
      (n) =>
        (cat === "all" || n.category === cat) &&
        (!tag || n.tags.includes(tag)) &&
        (!term || [n.title, n.description, n.author, ...n.tags].join(" ").toLowerCase().includes(term)),
    );
  }, [sorted, q, cat, tag]);
  const pages = Math.max(1, Math.ceil(filtered.length / PER_PAGE));
  const current = filtered.slice((page - 1) * PER_PAGE, page * PER_PAGE);
  const featured = sorted.find((n) => n.featured);
  const reset = () => setPage(1);

  return (
    <>
      <PageHero eyebrow={t("News & Announcements")} title={t("From the Party Secretariat")} text={t("Official news, announcements, press releases and upcoming events.")} image={IMG.faisalWide} />
      {featured && (
        <section className="bg-white pt-20">
          <div className="mx-auto max-w-7xl px-6"><Reveal><NewsCard article={featured} variant="feature" /></Reveal></div>
        </section>
      )}
      <section className="bg-white py-16 md:py-20">
        <div className="mx-auto max-w-7xl px-6">
          <div className="mb-10 flex flex-col gap-5 border-b border-line pb-6 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex flex-wrap gap-2" role="tablist" aria-label={t("News categories")}>
              {[{ value: "all", label: "All" }, ...NEWS_CATEGORIES].map((c) => (
                <button
                  key={c.value}
                  role="tab"
                  aria-selected={cat === c.value}
                  onClick={() => { setCat(c.value as NewsCategory | "all"); reset(); }}
                  className={cn("rounded-full border px-4 py-2 font-sans text-xs font-semibold uppercase tracking-wider transition", cat === c.value ? "border-deep bg-deep text-gold-light" : "border-line text-deep hover:border-mid")}
                >
                  {t(c.label)}
                </button>
              ))}
            </div>
            <label className="relative block w-full lg:w-80">
              <span className="sr-only">{t("Search news")}</span>
              <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-soft" />
              <input className="input !pl-9" placeholder={t("Search news…")} value={q} onChange={(e) => { setQ(e.target.value); reset(); }} />
            </label>
          </div>
          {tags.length > 0 && (
            <div className="-mt-4 mb-10 flex flex-wrap items-center gap-2 font-sans text-xs">
              <Tag size={13} className="text-gold" />
              {tags.map((tg) => (
                <button key={tg} onClick={() => { setTag(tag === tg ? null : tg); reset(); }} className={cn("rounded px-2 py-1", tag === tg ? "bg-gold text-deep" : "bg-gold-pale/70 text-deep hover:bg-gold-pale")}>#{tg}</button>
              ))}
            </div>
          )}
          {current.length ? (
            <Stagger className="grid gap-7 md:grid-cols-2 lg:grid-cols-3">
              {current.map((n) => <StaggerItem key={n.id}><NewsCard article={n} /></StaggerItem>)}
            </Stagger>
          ) : (
            <EmptyState title={t("No articles found")} text={t("Try a different search term or category.")} action={<Button variant="outline" onClick={() => { setQ(""); setCat("all"); setTag(null); }}>{t("Clear filters")}</Button>} />
          )}
          <Pagination page={page} pages={pages} onChange={(p) => { setPage(p); window.scrollTo({ top: 400, behavior: "smooth" }); }} />
        </div>
      </section>
    </>
  );
}

/* ── News detail ────────────────────────────────────────────────── */
export function ArticleView() {
  const { slug } = useParams<{ slug: string }>();
  const all = usePublishedL("news");
  const hydrated = useHydrated();
  const toast = useToast();
  const article = all.find((n) => n.slug === slug);

  if (!article) {
    if (!hydrated) return <div className="mx-auto max-w-4xl px-6 pb-24 pt-40"><Skeleton className="h-12 w-3/4" /><Skeleton className="mt-6 h-80 w-full" /></div>;
    return (
      <div className="mx-auto max-w-3xl px-6 pb-24 pt-44">
        <EmptyState title={t("Article not found")} text={t("This article may have been moved, unpublished or removed.")} action={<ButtonLink href="/news" variant="primary">{t("Back to news")}</ButtonLink>} />
      </div>
    );
  }
  const related = all.filter((n) => n.id !== article.id && (n.category === article.category || n.tags.some((t) => article.tags.includes(t)))).slice(0, 3);

  async function share() {
    const url = window.location.href;
    try {
      if (navigator.share) await navigator.share({ title: article!.title, url });
      else {
        await navigator.clipboard.writeText(url);
        toast(t("Article link copied to clipboard"));
      }
    } catch {
      /* user cancelled */
    }
  }

  return (
    <article>
      <header className="relative isolate overflow-hidden bg-deep pb-16 pt-40">
        <MediaImg src={article.featuredImage || article.thumbnail} alt="" className="absolute inset-0 -z-10 h-full w-full object-cover opacity-35" />
        <div className="absolute inset-0 -z-10 bg-gradient-to-t from-[#04140a] via-[#04140a]/80 to-[#04140a]/40" />
        <div className="mx-auto max-w-4xl px-6">
          <Link href="/news" className="mb-8 inline-flex items-center gap-2 font-sans text-xs uppercase tracking-[0.18em] text-gold-light hover:text-white"><ArrowLeft size={14} /> {t("All news")}</Link>
          <Reveal><span className="inline-block bg-gold px-2.5 py-1 font-sans text-[0.65rem] font-bold uppercase tracking-[0.18em] text-deep">{categoryLabel(article.category)}</span></Reveal>
          <Reveal delay={0.1}><h1 className="mt-5 font-display text-4xl font-bold leading-tight text-white md:text-6xl">{article.title}</h1></Reveal>
          <Reveal delay={0.2}>
            <p className="mt-6 flex flex-wrap items-center gap-5 font-sans text-sm text-gold-pale/80">
              <span className="flex items-center gap-1.5"><CalendarDays size={14} /> {formatDate(article.publishedAt)}</span>
              <span className="flex items-center gap-1.5"><User size={14} /> {article.author}</span>
              <span className="flex items-center gap-1.5"><Clock size={14} /> {Math.max(1, Math.round(article.content.split(/\s+/).length / 200))} {t("min read")}</span>
            </p>
          </Reveal>
        </div>
      </header>
      <div className="bg-white">
        <div className="mx-auto max-w-4xl px-6 py-14">
          {article.featuredImage && <MediaImg src={article.featuredImage} alt={article.title} className="-mt-24 mb-12 aspect-[16/8] w-full rounded-md object-cover shadow-[var(--shadow-lift)]" />}
          <p className="mb-8 border-l-[3px] border-gold pl-5 font-display text-2xl leading-snug text-deep">{article.description}</p>
          <ArticleBody content={article.content} />
          <div className="mt-12 flex flex-wrap items-center justify-between gap-4 border-t border-line pt-6">
            <div className="flex flex-wrap gap-2">
              {article.tags.map((t) => <span key={t} className="rounded bg-gold-pale px-2.5 py-1 font-sans text-xs text-deep">#{t}</span>)}
            </div>
            <Button variant="outline" size="sm" icon={<Share2 size={14} />} onClick={share}>{t("Share")}</Button>
          </div>
        </div>
      </div>
      {related.length > 0 && (
        <section className="bg-cream py-20">
          <div className="mx-auto max-w-7xl px-6">
            <SectionHeading eyebrow={t("Keep reading")} title={t("Related Articles")} />
            <div className="grid gap-7 md:grid-cols-3">{related.map((n) => <NewsCard key={n.id} article={n} />)}</div>
          </div>
        </section>
      )}
    </article>
  );
}

/* ── Media gallery ──────────────────────────────────────────────── */
export function MediaView() {
  const all = usePublishedL("media");
  const params = useSearchParams();
  const [type, setType] = useState<"all" | "image" | "video">((params.get("type") as "image" | "video" | null) ?? "all");
  const [cat, setCat] = useState(params.get("category") ?? "all");
  const [idx, setIdx] = useState<number | null>(null);
  const cats = useMemo(() => Array.from(new Set(all.map((m) => m.category))), [all]);
  const items: MediaItem[] = all.filter((m) => (type === "all" || m.type === type) && (cat === "all" || m.category === cat));

  return (
    <>
      <PageHero eyebrow={t("Media Gallery")} title={t("Photographs & Videos")} text={t("Events, conventions, national days and moments from across the country.")} image={IMG.crowdAerial} />
      <section className="bg-[#06180d] py-16 md:py-24">
        <div className="mx-auto max-w-7xl px-6">
          <div className="mb-10 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div className="flex gap-2" role="tablist" aria-label={t("Media type")}>
              {(["all", "image", "video"] as const).map((ty) => (
                <button key={ty} role="tab" aria-selected={type === ty} onClick={() => setType(ty)} className={cn("rounded-full border px-4 py-2 font-sans text-xs font-semibold uppercase tracking-wider", type === ty ? "border-gold bg-gold text-deep" : "border-gold/30 text-gold-pale hover:border-gold")}>
                  {ty === "all" ? t("All") : ty === "image" ? t("Photos") : t("Videos")}
                </button>
              ))}
            </div>
            <select aria-label={t("Category")} value={cat} onChange={(e) => setCat(e.target.value)} className="input !w-auto !border-gold/30 !bg-transparent !text-gold-pale">
              <option value="all" className="text-ink">{t("All categories")}</option>
              {cats.map((c) => <option key={c} value={c} className="text-ink">{t(c)}</option>)}
            </select>
          </div>
          <div className="-mt-4 mb-10 flex flex-wrap gap-2">
            {["all", ...cats].map((c) => (
              <button key={c} onClick={() => setCat(c)} className={cn("rounded px-3 py-1.5 font-sans text-xs", cat === c ? "bg-gold text-deep" : "bg-white/5 text-gold-pale/80 hover:bg-white/10")}>{c === "all" ? t("All categories") : t(c)}</button>
            ))}
          </div>
          {items.length ? (
            <div className="columns-1 gap-4 sm:columns-2 lg:columns-3 [&>*]:mb-4">
              {items.map((m, i) => (
                <Reveal key={m.id} delay={(i % 3) * 0.06} className="break-inside-avoid">
                  <MediaTile item={m} onOpen={() => setIdx(i)} className={i % 3 === 1 ? "aspect-[4/5]" : "aspect-[4/3]"} />
                </Reveal>
              ))}
            </div>
          ) : (
            <EmptyState title={t("No media in this view")} text={t("Try another filter.")} />
          )}
        </div>
      </section>
      <Lightbox items={items} index={idx} onIndex={setIdx} />
    </>
  );
}

/* ── Social media center ────────────────────────────────────────── */
export function SocialView() {
  const s = useSettingsL();
  const posts = usePublishedL("social");
  const by = (p: SocialPlatform) => posts.filter((x) => x.platform === p).sort((a, b) => b.date.localeCompare(a.date));
  const featured = posts.filter((p) => p.featured && p.platform !== "whatsapp").slice(0, 3);
  const wa = by("whatsapp")[0];
  // every platform except WhatsApp (which has its own band below) gets a column when it has a link or posts
  const cols = SOCIAL_ORDER.filter((p) => p !== "whatsapp")
    .map((p) => ({ p, url: socialUrl(s, p) }))
    .filter((c) => isSafeUrl(c.url) || by(c.p).length > 0);
  const handle = (p: SocialPlatform) => socialHandle(s, p);

  return (
    <>
      <PageHero eyebrow={t("Social Media")} title={t("Digital Communication Center")} text={s.social.intro || t("Follow the party's official channels for real-time updates, speeches and announcements.")}>
        <SocialLinks className="mt-8" size={18} />
      </PageHero>
      {featured.length > 0 && (
        <section className="border-b border-line bg-white py-14">
          <div className="mx-auto max-w-7xl px-6">
            <p className="eyebrow mb-6">{t("Featured updates")}</p>
            <div className="grid gap-5 md:grid-cols-3">
              {featured.map((p) => {
                const m = PLATFORM_META[p.platform];
                return (
                  <div key={p.id} className="flex gap-4 rounded-md border border-line/70 bg-cream p-5">
                    <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full text-white" style={{ background: m.color }}><m.Icon size={17} /></span>
                    <div className="min-w-0">
                      <p className="font-display text-lg leading-snug text-deep">{p.title}</p>
                      <p className="mt-1 line-clamp-2 font-sans text-sm text-ink-mid">{p.caption}</p>
                      <p className="mt-2 font-sans text-xs text-ink-soft">{t(m.label)} · {formatDate(p.date)}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      )}
      <section className="bg-geometric py-16 md:py-24">
        <div className={cn("mx-auto grid gap-10 px-6", cols.length === 3 ? "max-w-7xl lg:grid-cols-3" : "max-w-6xl lg:grid-cols-2")}>
          {cols.map(({ p, url }) => {
            const list = by(p);
            return (
              <div key={p}>
                <PlatformHeader platform={p} url={url} handle={handle(p)} />
                <div className="space-y-5">
                  {list.length ? list.map((post) => <Reveal key={post.id}><SocialPostPreview post={post} /></Reveal>) : isSafeUrl(url) ? <PlatformCta platform={p} url={url} /> : <EmptyState title={t("No posts yet")} text={t("New updates will appear here.")} />}
                </div>
              </div>
            );
          })}
        </div>
      </section>
      {(isSafeUrl(s.social.whatsappChannel) || wa) && <section className="bg-deep py-16">
        <div className="mx-auto grid max-w-6xl items-center gap-10 px-6 md:grid-cols-[1.2fr_1fr]">
          <div>
            <span className="grid h-14 w-14 place-items-center rounded-full bg-[#25D366] text-white"><PLATFORM_META.whatsapp.Icon size={26} /></span>
            <h2 className="mt-5 font-display text-4xl font-bold text-white">{t("Join our WhatsApp Channel")}</h2>
            <p className="mt-3 max-w-lg font-serif text-xl text-gold-pale/85">{t("Receive official announcements and updates directly on your phone — no group chats, just verified information.")}</p>
            {isSafeUrl(s.social.whatsappChannel) && <ButtonLink external href={s.social.whatsappChannel} variant="gold" size="lg" className="mt-7">{t("Join the Channel")}</ButtonLink>}
          </div>
          {wa && <WhatsappPreview post={wa} />}
        </div>
      </section>}
    </>
  );
}

/* ── Contact ────────────────────────────────────────────────────── */
export function ContactView() {
  const s = useSettingsL();
  const toast = useToast();
  const [form, setForm] = useState({ name: "", email: "", phone: "", subject: "", message: "", website: "" });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const set = (k: keyof typeof form) => (e: { target: { value: string } }) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const [startedAt] = useState(() => Date.now());
  async function submit(e: FormEvent) {
    e.preventDefault();
    const body = { name: form.name.trim(), email: form.email.trim(), phone: form.phone.trim(), subject: form.subject.trim() || t("General enquiry"), message: form.message.trim() };
    const errs = validators.messages({ ...body, read: false });
    setErrors(errs);
    if (Object.keys(errs).length) return toast(t("Please fix the highlighted fields."), "error");
    setBusy(true);
    try {
      await api.post("/api/v1/contact", { ...body, website: form.website, startedAt });
      setErrors({});
      setSent(true);
      setForm({ name: "", email: "", phone: "", subject: "", message: "", website: "" });
      toast(t("Thank you — your message has been sent to the secretariat."));
    } catch (err) {
      if (err instanceof ApiError) setErrors(err.fieldErrors);
      toast(err instanceof Error ? t(err.message) : t("Could not send the message."), "error");
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <PageHero eyebrow={t("Contact Us")} title={t("We Are Here to Listen")} text={t("Reach the central secretariat with questions, suggestions or requests.")} image={IMG.faisalSide} />
      <section className="bg-geometric py-20 md:py-28">
        <div className="mx-auto grid max-w-7xl gap-10 px-6 lg:grid-cols-[1fr_1.4fr]">
          <div className="space-y-5">
            {[
              { I: MapPin, h: "Central Secretariat", v: s.contact.address },
              { I: Phone, h: "Phone", v: s.contact.phone, href: `tel:${s.contact.phone.replace(/\s/g, "")}`, more: (s.contact.otherPhones ?? []).map((x) => ({ v: x, href: `tel:${x.replace(/[\s-]/g, "")}` })) },
              { I: Mail, h: "Email", v: s.contact.email, href: `mailto:${s.contact.email}`, more: (s.contact.otherEmails ?? []).map((x) => ({ v: x, href: `mailto:${x}` })) },
              { I: Clock, h: "Office Hours", v: s.contact.officeHours },
            ].map(({ I, h, v, href, more }) => (
              <Reveal key={h}>
                <div className="flex gap-4 rounded-md border border-line/70 bg-white p-5">
                  <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-deep text-gold-light"><I size={18} /></span>
                  <div>
                    <p className="eyebrow !text-[0.62rem]">{t(h)}</p>
                    {href ? <a href={href} dir="ltr" className="mt-1 block break-all font-serif text-lg text-deep hover:text-mid">{v}</a> : <p className="mt-1 font-serif text-lg text-deep">{v}</p>}
                    {more?.map((m) => <a key={m.v} href={m.href} dir="ltr" className="block break-all font-serif text-lg text-deep hover:text-mid">{m.v}</a>)}
                  </div>
                </div>
              </Reveal>
            ))}
            <div className="overflow-hidden rounded-md border border-line/70">
              <iframe title={t("Map")} className="h-64 w-full grayscale-[30%]" loading="lazy" referrerPolicy="no-referrer-when-downgrade" src={`https://maps.google.com/maps?q=${encodeURIComponent(s.contact.mapQuery)}&z=12&output=embed`} />
            </div>
          </div>
          <Reveal>
            <div className="overflow-hidden rounded-md border border-line bg-white shadow-[var(--shadow-brand)]">
              <div className="flex items-center gap-3 border-b-2 border-gold bg-deep px-7 py-4">
                <Send size={18} className="text-gold" />
                <h2 className="font-display text-xl text-white">{t("Send us a message")}</h2>
              </div>
              {sent ? (
                <div className="p-10 text-center">
                  <p className="font-display text-3xl text-deep">{t("Message received")}</p>
                  <p className="mt-2 font-serif text-lg text-ink-mid">{t("The secretariat will get back to you as soon as possible.")}</p>
                  <Button className="mt-6" variant="outline" onClick={() => setSent(false)}>{t("Send another message")}</Button>
                </div>
              ) : (
                <form onSubmit={submit} noValidate className="grid gap-5 p-7 sm:grid-cols-2">
                  <TextField label={t("Full name")} required value={form.name} onChange={set("name")} error={errors.name} autoComplete="name" />
                  <TextField label={t("Email")} type="email" required value={form.email} onChange={set("email")} error={errors.email} autoComplete="email" />
                  <TextField label={t("Phone")} type="tel" value={form.phone} onChange={set("phone")} autoComplete="tel" />
                  <TextField label={t("Subject")} value={form.subject} onChange={set("subject")} />
                  <TextArea className="sm:col-span-2" label={t("Message")} required rows={6} value={form.message} onChange={set("message")} error={errors.message} maxLength={2000} />
                  <input type="text" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden value={form.website} onChange={set("website")} />
                  <div className="sm:col-span-2"><Button type="submit" size="lg" loading={busy} className="w-full" icon={<Send size={16} />}>{t("Send Message")}</Button></div>
                </form>
              )}
            </div>
          </Reveal>
        </div>
      </section>
    </>
  );
}
