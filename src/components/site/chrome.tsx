"use client";

import { t } from "@/lib/i18n";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronDown, Menu, X, Phone, Mail, MapPin, ArrowRight, Lock } from "lucide-react";
import { useSettingsL } from "@/lib/data/hooks";
import { MediaImg } from "@/components/ui/media";
import { PLATFORM_META } from "@/components/icons/brand";
import { SOCIAL_ORDER, socialUrl } from "@/components/site/social";
import { cn, isSafeUrl } from "@/lib/utils";
import { LanguageToggle } from "@/lib/i18n";
import { usePublishedL } from "@/lib/data/hooks";

type NavChild = { label: string; href: string; text?: string };
type NavItem = { label: string; href: string; children?: NavChild[]; wide?: boolean };
export const NAV: NavItem[] = [
  { label: "Home", href: "/" },
  {
    label: "About",
    href: "/about",
    wide: true,
    children: [
      { label: "About Us", href: "/about", text: "Who we are and what we stand for" },
      { label: "Vision & Mission", href: "/vision", text: "Our ideology and goals" },
      { label: "Principles", href: "/vision#principles", text: "The principles that guide us" },
      { label: "History", href: "/history", text: "From 1906 to today" },
      { label: "Office Bearers", href: "/leadership", text: "President & central office-bearers" },
      { label: "Party Structure", href: "/leadership#structure", text: "Central to union council bodies" },
      { label: "Party Wings", href: "/wings", text: "13 wings, central & provincial" },
      { label: "Party Constitution", href: "/constitution", text: "Our charter and rules" },
    ],
  },
  { label: "Manifesto", href: "/manifesto", children: [{ label: "Manifesto Overview", href: "/manifesto", text: "All policy priorities" }] },
  {
    label: "Media",
    href: "/news",
    wide: true,
    children: [
      { label: "News & Announcements", href: "/news", text: "Latest news and events" },
      { label: "Press Releases", href: "/news?category=press-release", text: "Official statements" },
      { label: "Press Conferences", href: "/media?category=Press%20Conference", text: "Media briefings" },
      { label: "Image Gallery", href: "/media?type=image", text: "Photographs" },
      { label: "Videos", href: "/media?type=video", text: "Speeches and highlights" },
      { label: "Party Anthems", href: "/media?category=Party%20Anthems", text: "Official anthems" },
      { label: "Publications", href: "/publications", text: "Newsletters & reports" },
      { label: "Social Media", href: "/social", text: "Facebook, X, YouTube, Instagram, WhatsApp" },
    ],
  },
  {
    label: "Join",
    href: "/membership",
    children: [
      { label: "Become a Member", href: "/membership", text: "Apply online in minutes" },
      { label: "Track Application", href: "/membership#track", text: "Check your status" },
      { label: "Talent Bank", href: "/talent-bank", text: "Register your expertise" },
    ],
  },
  { label: "Contact", href: "/contact" },
];

export function Logo({ light = true, compact = false }: { light?: boolean; compact?: boolean }) {
  const s = useSettingsL();
  return (
    <Link href="/" className="group flex items-center gap-3" aria-label={`${s.siteName} — home`}>
      <span className={cn("grid h-12 w-12 shrink-0 place-items-center overflow-hidden rounded-full shadow-[0_0_20px_rgba(200,153,58,.3)] transition-transform group-hover:scale-105", !s.logo && "border-2 border-gold bg-[radial-gradient(circle,var(--green-light)_0%,var(--green-deep)_100%)]")}>
        {s.logo ? (
          <MediaImg src={s.logo} alt={`${s.siteName} logo`} className="h-full w-full object-contain" />
        ) : (
          <span className="text-center font-display text-[0.62rem] font-bold leading-tight text-gold">{t("PML")}<br />{t("KQK")}</span>
        )}
      </span>
      {!compact && (
        <span className="leading-tight">
          <span className={cn("block font-display text-[1.02rem] font-bold", light ? "text-white" : "text-deep")}>
            {s.shortName.replace(/\s*\(.*\)/, "")} <span className="text-gold-light">{s.shortName.match(/\(.*\)/)?.[0]}</span>
          </span>
          <span className={cn("hidden whitespace-nowrap font-sans text-[0.56rem] sm:block uppercase tracking-[0.14em]", light ? "text-gold-light/90" : "text-gold")}>{s.slogan}</span>
        </span>
      )}
    </Link>
  );
}

export function Navbar() {
  const s = useSettingsL();
  const pathname = usePathname();
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const [menu, setMenu] = useState<string | null>(null);

  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 40);
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);
  useEffect(() => {
    setOpen(false);
    setMenu(null);
  }, [pathname]);

  const policies = usePublishedL("policies");
  const nav = NAV.map((item) =>
    item.label === "Manifesto"
      ? {
          ...item,
          children: [
            ...item.children!,
            ...policies.slice(0, 6).map((p): NavChild => ({ label: p.title, href: `/manifesto#${p.slug}` })),
            ...(policies.length > 6 ? [{ label: "All manifesto sections", href: "/manifesto", text: `${policies.length} sections` } as NavChild] : []),
          ],
        }
      : item,
  );
  const active = (href: string) => {
    const path = href.split(/[?#]/)[0];
    return path === "/" ? pathname === "/" : pathname.startsWith(path);
  };

  return (
    <header className="fixed inset-x-0 top-0 z-50">
      <div className={cn("hidden overflow-hidden bg-deep/95 transition-all duration-500 md:block", scrolled ? "max-h-0" : "max-h-10")}>
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-1.5 font-sans text-[0.75rem] text-gold-light/90">
          <div className="flex items-center gap-5">
            <a dir="ltr" href={`tel:${s.contact.phone.replace(/\s/g, "")}`} className="flex items-center gap-1.5 hover:text-white"><Phone size={12} /> {s.contact.phone}</a>
            <a dir="ltr" href={`mailto:${s.contact.email}`} className="flex items-center gap-1.5 hover:text-white"><Mail size={12} /> {s.contact.email}</a>
          </div>
          <div className="flex items-center gap-5">
            <Link href="/talent-bank" className="hover:text-white">{t("Talent Bank")}</Link>
            <Link href="/publications" className="hover:text-white">{t("Publications")}</Link>
            <span className="font-urdu text-[0.95rem] leading-none" lang="ur" dir="rtl">{s.urduTagline}</span>
          </div>
        </div>
      </div>
      <div className={cn("border-b transition-all duration-500", scrolled || open ? "border-gold/60 bg-deep/95 shadow-xl backdrop-blur-md" : "border-transparent bg-gradient-to-b from-black/55 to-transparent")}>
        <nav aria-label={t("Main")} className="mx-auto flex h-[74px] max-w-7xl items-center justify-between gap-6 px-5 sm:px-6">
          <Logo />
          <ul className="hidden items-center gap-0.5 xl:flex" onMouseLeave={() => setMenu(null)}>
            {nav.map((item) => (
              <li key={item.label} className="relative" onMouseEnter={() => setMenu(item.children ? item.label : null)}>
                {item.children ? (
                  <button
                    className={cn("flex items-center gap-1 rounded px-3 py-2 font-sans text-[0.76rem] font-medium uppercase tracking-[0.1em] transition-colors", item.children.some((c) => active(c.href)) ? "text-gold-light" : "text-white/90 hover:text-gold-light")}
                    aria-expanded={menu === item.label}
                    aria-haspopup="true"
                    onClick={() => setMenu(menu === item.label ? null : item.label)}
                  >
                    {t(item.label)} <ChevronDown size={14} className={cn("transition-transform", menu === item.label && "rotate-180")} />
                  </button>
                ) : (
                  <Link
                    href={item.href}
                    className={cn("relative block rounded px-3 py-2 font-sans text-[0.76rem] font-medium uppercase tracking-[0.1em] transition-colors", active(item.href) ? "text-gold-light" : "text-white/90 hover:text-gold-light")}
                  >
                    {t(item.label)}
                    {active(item.href) && <motion.span layoutId="nav-underline" className="absolute inset-x-3.5 -bottom-0.5 h-0.5 bg-gold" />}
                  </Link>
                )}
                <AnimatePresence>
                  {item.children && menu === item.label && (
                    <motion.div
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: 8 }}
                      transition={{ duration: 0.2 }}
                      className={cn("absolute left-1/2 top-full -translate-x-1/2 pt-3", item.wide ? "w-[560px]" : "w-72")}
                    >
                      <div className={cn("max-h-[70vh] overflow-y-auto rounded-md border border-gold/30 bg-white shadow-2xl", item.wide && "grid grid-cols-2")}>
                        {item.children.map((c) => (
                          <Link key={c.href} href={c.href} onClick={() => setMenu(null)} className="group flex items-start gap-3 border-b border-line/50 px-5 py-3 hover:bg-cream">
                            <span className="mt-2 h-1.5 w-1.5 shrink-0 rotate-45 bg-gold transition-transform group-hover:scale-150" />
                            <span>
                              <span className="block font-display text-[0.98rem] text-deep">{t(c.label)}</span>
                              {c.text && <span className="block font-sans text-xs text-ink-soft">{t(c.text)}</span>}
                            </span>
                          </Link>
                        ))}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </li>
            ))}
          </ul>
          <div className="flex items-center gap-2">
            <LanguageToggle />
            <Link href="/membership" className="hidden h-10 items-center gap-2 rounded bg-gold px-5 font-sans text-[0.8rem] font-semibold uppercase tracking-wider text-deep transition hover:bg-gold-light sm:inline-flex">
              {t("Join Us")} <ArrowRight size={15} />
            </Link>
            <button className="grid h-10 w-10 place-items-center rounded text-white xl:hidden" aria-label={open ? "Close menu" : "Open menu"} aria-expanded={open} onClick={() => setOpen((v) => !v)} data-mobile-toggle>
              {open ? <X /> : <Menu />}
            </button>
          </div>
        </nav>
        <AnimatePresence>
          {open && (
            <motion.div initial={{ height: 0 }} animate={{ height: "auto" }} exit={{ height: 0 }} className="overflow-hidden border-t border-gold/30 xl:hidden">
              <ul className="max-h-[calc(100vh-74px)] overflow-y-auto px-5 py-3">
                {nav.map((item) =>
                  item.children ? (
                    <li key={item.label} className="border-b border-white/10 py-2">
                      <span className="eyebrow block py-1">{t(item.label)}</span>
                      {item.children.map((c) => (
                        <Link key={c.href} href={c.href} onClick={() => setOpen(false)} className={cn("block py-1.5 pl-3 font-display text-[1.05rem]", active(c.href) ? "text-gold-light" : "text-white")}>
                          {t(c.label)}
                        </Link>
                      ))}
                    </li>
                  ) : (
                    <li key={item.label} className="border-b border-white/10">
                      <Link href={item.href} className={cn("block py-3 font-display text-lg", active(item.href) ? "text-gold-light" : "text-white")}>
                        {t(item.label)}
                      </Link>
                    </li>
                  ),
                )}
                <li className="py-4">
                  <Link href="/membership" className="flex h-12 items-center justify-center gap-2 rounded bg-gold font-sans font-semibold uppercase tracking-wider text-deep">
                    {t("Become a Member")} <ArrowRight size={16} />
                  </Link>
                </li>
              </ul>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </header>
  );
}

export function SocialLinks({ className, size = 17 }: { className?: string; size?: number }) {
  const s = useSettingsL();
  const links = SOCIAL_ORDER.map((k) => ({ k, url: socialUrl(s, k) })).filter((l) => isSafeUrl(l.url));
  return (
    <div className={cn("flex gap-2", className)}>
      {links.map(({ k, url }) => {
        const { Icon, label } = PLATFORM_META[k];
        return (
          <a key={k} href={url} target="_blank" rel="noopener noreferrer" aria-label={t(label)} className="grid h-9 w-9 place-items-center rounded-full border border-gold/40 text-gold-light transition hover:border-gold hover:bg-gold hover:text-deep">
            <Icon size={size} />
          </a>
        );
      })}
    </div>
  );
}

export function Footer() {
  const s = useSettingsL();
  const year = new Date().getFullYear();
  return (
    <>
    <div aria-hidden className="relative overflow-hidden bg-white">
      <img src="/brand/monuments-skyline.webp" alt="" loading="lazy" className="mx-auto block h-[80px] w-full object-cover object-bottom sm:h-[120px] lg:h-auto lg:max-h-[190px] lg:object-contain" />
    </div>
    <footer className="bg-geometric-dark relative border-t-[3px] border-gold text-gold-pale">
      <div className="mx-auto grid max-w-7xl gap-12 px-6 py-16 md:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1.3fr]">
        <div>
          <Logo />
          <p className="mt-5 max-w-sm font-serif text-[1.02rem] leading-relaxed text-gold-pale/85">{s.footer.about}</p>
          <SocialLinks className="mt-6" />
        </div>
        <div>
          <h3 className="eyebrow mb-4">{t("The Party")}</h3>
          <ul className="space-y-2.5 font-sans text-sm">
            {[["About Us", "/about"], ["Leadership", "/leadership"], ["History", "/history"], ["Vision & Mission", "/vision"], ["Manifesto", "/manifesto"], ["Party Wings", "/wings"], ["Constitution", "/constitution"]].map(([l, h]) => (
              <li key={h}><Link href={h} className="text-gold-pale/80 transition hover:text-gold-light">{t(l)}</Link></li>
            ))}
          </ul>
        </div>
        <div>
          <h3 className="eyebrow mb-4">{t("Media Center")}</h3>
          <ul className="space-y-2.5 font-sans text-sm">
            {[["News & Announcements", "/news"], ["Media Gallery", "/media"], ["Publications", "/publications"], ["Social Media", "/social"], ["Membership", "/membership"], ["Talent Bank", "/talent-bank"], ["Track Application", "/membership#track"], ["Contact Us", "/contact"]].map(([l, h]) => (
              <li key={h}><Link href={h} className="text-gold-pale/80 transition hover:text-gold-light">{t(l)}</Link></li>
            ))}
          </ul>
        </div>
        <div>
          <h3 className="eyebrow mb-4">{t("Contact")}</h3>
          <ul className="space-y-3.5 font-sans text-sm text-gold-pale/85">
            <li className="flex gap-3"><MapPin size={16} className="mt-0.5 shrink-0 text-gold" /> {s.contact.address}</li>
            <li className="flex gap-3"><Phone size={16} className="mt-0.5 shrink-0 text-gold" /><a dir="ltr" href={`tel:${s.contact.phone.replace(/\s/g, "")}`} className="hover:text-gold-light">{s.contact.phone}</a></li>
            <li className="flex gap-3"><Mail size={16} className="mt-0.5 shrink-0 text-gold" /><a dir="ltr" href={`mailto:${s.contact.email}`} className="break-all hover:text-gold-light">{s.contact.email}</a></li>
          </ul>
        </div>
      </div>
      <div className="border-t border-gold/25">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-3 px-6 py-5 text-center font-sans text-[0.75rem] text-gold-pale/70 md:flex-row md:text-left">
          <p>© {year} {s.footer.copyright}</p>
          <p className="tracking-[0.25em] text-gold-light">{s.slogan.toUpperCase()}</p>
          <p>
            {t("Developed by")}{" "}
            <a href="https://syed-m-tayyab-portfolio.netlify.app/" target="_blank" rel="noopener noreferrer" className="font-semibold text-gold-light underline decoration-gold/40 underline-offset-4 transition hover:text-white hover:decoration-white">
              {t("Syed Muhammad Tayyab")}
            </a>
          </p>
        </div>
      </div>
    </footer>
    </>
  );
}

/** Decorative skyline of national monuments (Minar-e-Pakistan, Faisal Mosque, Mazar-e-Quaid). */
function Monuments() {
  return (
    <svg aria-hidden viewBox="0 0 1440 120" preserveAspectRatio="xMidYMax slice" className="pointer-events-none absolute inset-x-0 bottom-0 h-[96px] w-full text-deep">
      <path fill="currentColor" d="M0 120V104h120v-6h40v6h60l10-14h24l10 14h70V92h12V60h4v32h12v12h80l6-30 4-26 3-34 3 34 4 26 6 30h18l2-10h16l2 10h70l20-24h90l20 24h40V80c0-18 14-32 32-36 18 4 32 18 32 36v24h40V50h3V20l2-12 2 12v30h3v54h20l42-38h6l42 38h20V50h3V20l2-12 2 12v30h3v54h60l6-16h40l6 16h90V96h30v8h130v16z" />
      <path fill="currentColor" d="M1340 104h100v16h-100z" />
    </svg>
  );
}
