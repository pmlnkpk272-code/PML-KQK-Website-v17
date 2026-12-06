"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import {
  LayoutDashboard, Globe, LayoutTemplate, FileText, Users, History, Newspaper, Images, Share2, IdCard, Inbox, Settings,
  LogOut, Menu, X, ExternalLink, Lock, User, LoaderCircle, ShieldCheck, CloudCheck, KeyRound, ScrollText, BookOpenText, Network, Lightbulb,
} from "lucide-react";
import { checkSession, databaseConnected, login, loginSecondStep, logout, markSignedOut, useSession, type LoginResult } from "@/lib/auth/session";
import { api, onSignedOut } from "@/lib/api/client";
import { reloadAdminData, startAdminSync, subscribePending } from "@/lib/data/sync";
import { useToast } from "@/components/ui/feedback";
import { useCollection, useProfile, useSettings } from "@/lib/data/hooks";
import { ROLE_LABELS } from "@/lib/auth/permissions";
import { forceEnglish } from "@/lib/i18n";
import { Button } from "@/components/ui/primitives";
import { MediaImg } from "@/components/ui/media";
import { cn } from "@/lib/utils";

const NAV = [
  { group: "Overview", items: [{ href: "/PML!@dm!n73", label: "Dashboard", icon: LayoutDashboard }] },
  {
    group: "Website",
    items: [
      { href: "/PML!@dm!n73/website", label: "Website Settings", icon: Globe },
      { href: "/PML!@dm!n73/homepage", label: "Homepage Sections", icon: LayoutTemplate },
      { href: "/PML!@dm!n73/pages", label: "About, Heritage & Constitution", icon: FileText },
    ],
  },
  {
    group: "Content",
    items: [
      { href: "/PML!@dm!n73/leaders", label: "Leadership", icon: Users },
      { href: "/PML!@dm!n73/history", label: "History", icon: History },
      { href: "/PML!@dm!n73/news", label: "News", icon: Newspaper },
      { href: "/PML!@dm!n73/media", label: "Media", icon: Images },
      { href: "/PML!@dm!n73/social", label: "Social Media", icon: Share2 },
      { href: "/PML!@dm!n73/publications", label: "Publications", icon: BookOpenText },
    ],
  },
  {
    group: "Organisation",
    items: [
      { href: "/PML!@dm!n73/manifesto", label: "Manifesto", icon: ScrollText },
      { href: "/PML!@dm!n73/wings", label: "Party Wings", icon: Network },
    ],
  },
  {
    group: "People",
    items: [
      { href: "/PML!@dm!n73/members", label: "Membership", icon: IdCard, badge: "pending" as const },
      { href: "/PML!@dm!n73/talent", label: "Talent Bank", icon: Lightbulb, badge: "talent" as const },
      { href: "/PML!@dm!n73/messages", label: "Messages", icon: Inbox, badge: "unread" as const },
    ],
  },
  { group: "Account", items: [{ href: "/PML!@dm!n73/settings", label: "Settings", icon: Settings }] },
];

function LoginScreen() {
  const s = useSettings();
  const [u, setU] = useState("");
  const [p, setP] = useState("");
  const [code, setCode] = useState("");
  const [step, setStep] = useState<"password" | "code">("password");
  const [err, setErr] = useState("");
  const [lockedUntil, setLockedUntil] = useState(0);
  const [now, setNow] = useState(() => Date.now());
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (!lockedUntil) return;
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, [lockedUntil]);
  const lockLeft = Math.max(0, Math.ceil((lockedUntil - now) / 1000));
  const locked = lockLeft > 0;

  function show(r: LoginResult) {
    if (r.ok || "twoFactor" in r) return;
    let msg = r.message;
    if (r.attemptsLeft !== undefined && !r.locked) msg += r.attemptsLeft === 1 ? " 1 attempt left before sign-in is locked." : ` ${r.attemptsLeft} attempts left before sign-in is locked.`;
    if (r.locked && r.retryAfter) { setLockedUntil(Date.now() + r.retryAfter * 1000); setNow(Date.now()); }
    if (r.restart) { setStep("password"); setCode(""); }
    setErr(msg);
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (locked) return;
    setBusy(true);
    setErr("");
    const r = step === "password" ? await login(u, p) : await loginSecondStep(code);
    setBusy(false);
    if (!r.ok && "twoFactor" in r) { setStep("code"); setP(""); return; }
    if (!r.ok) return show(r);
    setP("");
  }
  const mm = `${Math.floor(lockLeft / 60)}:${String(lockLeft % 60).padStart(2, "0")}`;
  return (
    <div className="bg-geometric-dark flex min-h-screen items-center justify-center p-4">
      <form onSubmit={submit} className="w-full max-w-sm rounded-xl bg-white p-8 shadow-2xl">
        <div className="mb-6 text-center">
          {s?.logo ? <MediaImg src={s.logo} alt="Party logo" className="mx-auto h-[84px] w-[84px] object-contain" /> : <div className="mx-auto grid h-[70px] w-[70px] place-items-center rounded-full border-[3px] border-gold bg-deep font-display text-[0.7rem] font-bold leading-tight text-gold">PML<br />KQK</div>}
          <h1 className="mt-3 font-display text-xl text-deep">Admin Dashboard</h1>
          <p className="font-sans text-xs uppercase tracking-[0.12em] text-ink-soft">{s?.siteName ?? "Pakistan Muslim League (KQK)"}</p>
        </div>
        {!databaseConnected && (
          <div role="alert" className="mb-5 rounded border border-danger/40 bg-[#fdf2f2] p-3 font-sans text-[0.8rem] text-[#922b21]">
            <strong>Database not connected.</strong> In Vercel open this project → <strong>Storage</strong> → <strong>Create Database</strong> → <strong>Neon</strong> → <strong>Connect</strong>, then <strong>Redeploy</strong>. Until then the website shows its built-in content and changes cannot be saved.
          </div>
        )}
        {step === "password" ? (
          <>
            <label className="label" htmlFor="u">Username</label>
            <div className="relative mb-4 mt-1">
              <User size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-soft" />
              <input id="u" className="input !pl-9 font-sans" autoComplete="username" maxLength={80} value={u} onChange={(e) => setU(e.target.value)} required disabled={locked} />
            </div>
            <label className="label" htmlFor="p">Password</label>
            <div className="relative mt-1">
              <Lock size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-soft" />
              <input id="p" type="password" className="input !pl-9 font-sans" autoComplete="current-password" maxLength={200} value={p} onChange={(e) => setP(e.target.value)} required disabled={locked} />
            </div>
          </>
        ) : (
          <>
            <div className="mb-4 flex gap-3 rounded border border-gold/50 bg-gold-pale/60 p-3 font-sans text-[0.8rem] text-ink-mid">
              <ShieldCheck size={18} className="mt-0.5 shrink-0 text-mid" />
              <p>Open your authenticator app and enter the 6-digit code for <strong>PML (KQK) Admin</strong>.</p>
            </div>
            <label className="label" htmlFor="code">Verification code</label>
            <input id="code" className="input mt-1 text-center font-mono text-2xl tracking-[0.4em]" inputMode="numeric" autoComplete="one-time-code" maxLength={6} pattern="\d{6}" value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))} required autoFocus disabled={locked} />
          </>
        )}
        {err && <p role="alert" className="mt-3 font-sans text-sm text-danger">{err}</p>}
        {locked && <p className="mt-2 font-sans text-sm font-semibold text-deep" aria-live="polite">Try again in {mm}</p>}
        <Button type="submit" className="mt-6 w-full" size="lg" loading={busy} disabled={locked}>{step === "password" ? "Sign in" : "Verify"}</Button>
        {step === "code" ? (
          <button type="button" onClick={() => { setStep("password"); setErr(""); setCode(""); }} className="mt-4 block w-full text-center font-sans text-xs text-mid hover:underline">← Use a different account</button>
        ) : (
          <Link href="/" className="mt-4 block text-center font-sans text-xs text-mid hover:underline">← Back to website</Link>
        )}
        <p className="mt-5 flex items-center justify-center gap-1.5 font-sans text-[0.68rem] text-ink-soft"><ShieldCheck size={12} /> Protected sign-in · locked after 5 wrong attempts</p>
      </form>
    </div>
  );
}

/** First sign-in with the starting password: a new password must be chosen before anything else. */
function FirstPasswordScreen() {
  const [pw, setPw] = useState({ current: "", next: "", confirm: "" });
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  async function submit(e: FormEvent) {
    e.preventDefault();
    setErr("");
    if (pw.next !== pw.confirm) return setErr("The new passwords do not match.");
    setBusy(true);
    try {
      await api.post("/api/v1/admin/password", { current: pw.current, next: pw.next });
      await checkSession();
    } catch (e2) {
      setErr(e2 instanceof Error ? e2.message : "Could not change the password.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="bg-geometric-dark flex min-h-screen items-center justify-center p-4">
      <form onSubmit={submit} className="w-full max-w-md rounded-xl bg-white p-8 shadow-2xl">
        <div className="mb-5 flex items-center gap-3">
          <span className="grid h-11 w-11 place-items-center rounded-full bg-gold-pale text-deep"><KeyRound size={20} /></span>
          <div>
            <h1 className="font-display text-xl text-deep">Choose your own password</h1>
            <p className="font-sans text-xs text-ink-soft">Required once, before the dashboard opens.</p>
          </div>
        </div>
        <p className="mb-5 rounded border border-gold/50 bg-gold-pale/60 p-3 font-sans text-[0.8rem] text-ink-mid">
          You signed in with the starting password. Replace it now so that only you can open the dashboard. Use at least 10 characters and mix three of: lowercase, uppercase, numbers, symbols.
        </p>
        <label className="label" htmlFor="fp-c">Current (starting) password</label>
        <input id="fp-c" type="password" className="input mt-1 mb-4 font-sans" autoComplete="current-password" value={pw.current} onChange={(e) => setPw({ ...pw, current: e.target.value })} required />
        <label className="label" htmlFor="fp-n">New password</label>
        <input id="fp-n" type="password" className="input mt-1 mb-4 font-sans" autoComplete="new-password" value={pw.next} onChange={(e) => setPw({ ...pw, next: e.target.value })} required minLength={10} />
        <label className="label" htmlFor="fp-r">Repeat new password</label>
        <input id="fp-r" type="password" className="input mt-1 font-sans" autoComplete="new-password" value={pw.confirm} onChange={(e) => setPw({ ...pw, confirm: e.target.value })} required />
        {err && <p role="alert" className="mt-3 font-sans text-sm text-danger">{err}</p>}
        <Button type="submit" className="mt-6 w-full" size="lg" loading={busy}>Save new password</Button>
        <button type="button" onClick={() => void logout()} className="mt-4 block w-full text-center font-sans text-xs text-mid hover:underline">Log out</button>
      </form>
    </div>
  );
}

function Loading() {
  return <div className="grid min-h-screen place-items-center bg-[#f3f1ea]"><LoaderCircle className="animate-spin text-mid" /></div>;
}

/** Shows "Saving…" while changes are on their way to the server. */
function SaveStatus() {
  const [n, setN] = useState(0);
  useEffect(() => subscribePending(setN), []);
  return n > 0 ? (
    <span className="inline-flex items-center gap-1.5 font-sans text-xs text-[var(--a-muted)]" role="status"><LoaderCircle size={13} className="animate-spin" /> Saving…</span>
  ) : (
    <span className="hidden items-center gap-1.5 font-sans text-xs text-[var(--a-muted)] sm:inline-flex"><CloudCheck size={14} className="text-[#155d30]" /> All changes saved</span>
  );
}

export function AdminShell({ children }: { children: ReactNode }) {
  forceEnglish();
  const session = useSession();
  const toast = useToast();
  const [loaded, setLoaded] = useState(false);
  const [loadErr, setLoadErr] = useState("");

  useEffect(() => { void checkSession(); return onSignedOut(markSignedOut); }, []);
  const mustChange = session.status === "signed-in" && !!session.profile.mustChangePassword;
  useEffect(() => {
    if (session.status !== "signed-in" || mustChange) { setLoaded(false); return; }
    let alive = true;
    setLoadErr("");
    reloadAdminData()
      .then(() => alive && setLoaded(true))
      .catch((e) => alive && setLoadErr(e instanceof Error ? e.message : "Could not load the dashboard."));
    const stop = startAdminSync((m) => toast(m, "error"));
    return () => { alive = false; stop(); };
  }, [session.status, mustChange, toast]);

  if (session.status === "unknown") return <Loading />;
  if (session.status === "signed-out") return <LoginScreen />;
  if (mustChange) return <FirstPasswordScreen />;
  if (loadErr)
    return (
      <div className="grid min-h-screen place-items-center bg-[#f3f1ea] p-6 text-center font-sans">
        <div><p className="text-danger">{loadErr}</p><Button className="mt-4" onClick={() => location.reload()}>Try again</Button></div>
      </div>
    );
  if (!loaded) return <Loading />;
  return <AdminFrame>{children}</AdminFrame>;
}

function AdminFrame({ children }: { children: ReactNode }) {
  const profile = useProfile();
  const pathname = usePathname();
  const router = useRouter();
  const apps = useCollection("applications");
  const msgs = useCollection("messages");
  const settings = useSettings();
  const talent = useCollection("talent");
  const [open, setOpen] = useState(false);
  useEffect(() => setOpen(false), [pathname]);
  const [landed, setLanded] = useState(false);
  useEffect(() => {
    if (landed) return;
    setLanded(true);
    const landing = profile?.prefs?.landing;
    if (pathname === "/PML!@dm!n73" && landing && landing !== "/PML!@dm!n73" && landing.startsWith("/PML!@dm!n73")) router.push(landing);
  }, [landed, pathname, profile, router]);

  const counts = { pending: apps.filter((a) => a.status === "pending").length, unread: msgs.filter((m) => !m.read).length, talent: talent.filter((t) => t.status === "new").length };
  const isActive = (href: string) => (href === "/PML!@dm!n73" ? pathname === "/PML!@dm!n73" : pathname.startsWith(href));

  const sidebar = (
    <nav aria-label="Admin" className="flex h-full flex-col">
      <div className="flex items-center gap-3 border-b border-gold/25 px-5 py-4">
        {settings.logo ? <MediaImg src={settings.logo} alt="" className="h-10 w-10 object-contain" /> : <span className="grid h-10 w-10 place-items-center rounded-full border-2 border-gold bg-[radial-gradient(circle,var(--green-light),var(--green-deep))] font-display text-[0.52rem] font-bold leading-tight text-gold">PML<br />KQK</span>}
        <div className="leading-tight">
          <p className="font-display text-[0.95rem] text-white">PML <span className="text-gold-light">(KQK)</span></p>
          <p className="font-sans text-[0.6rem] uppercase tracking-[0.18em] text-gold-pale/60">Control Center</p>
        </div>
      </div>
      <div className="thin-scroll flex-1 overflow-y-auto px-3 py-4">
        {NAV.map((g) => (
          <div key={g.group} className="mb-5">
            <p className="mb-1.5 px-3 font-sans text-[0.6rem] font-semibold uppercase tracking-[0.2em] text-gold-pale/45">{g.group}</p>
            {g.items.map((it) => {
              const n = "badge" in it && it.badge ? counts[it.badge] : 0;
              return (
                <Link
                  key={it.href}
                  href={it.href}
                  aria-current={isActive(it.href) ? "page" : undefined}
                  className={cn("mb-0.5 flex items-center gap-3 rounded-md px-3 py-2 font-sans text-[0.85rem] transition", isActive(it.href) ? "bg-gold text-deep font-semibold" : "text-gold-pale/80 hover:bg-white/5 hover:text-white")}
                >
                  <it.icon size={17} /> <span className="flex-1">{it.label}</span>
                  {n > 0 && <span className={cn("rounded-full px-1.5 text-[0.65rem] font-bold", isActive(it.href) ? "bg-deep text-gold-light" : "bg-gold text-deep")}>{n}</span>}
                </Link>
              );
            })}
          </div>
        ))}
      </div>
      <div className="border-t border-gold/25 p-3">
        <Link href="/" target="_blank" className="flex items-center gap-2 rounded-md px-3 py-2 font-sans text-xs text-gold-pale/70 hover:bg-white/5"><ExternalLink size={14} /> View live website</Link>
        <button onClick={async () => { await logout(); router.push("/PML!@dm!n73"); }} className="flex w-full items-center gap-2 rounded-md px-3 py-2 font-sans text-xs text-gold-pale/70 hover:bg-white/5"><LogOut size={14} /> Log out</button>
      </div>
    </nav>
  );

  return (
    <div className={cn("admin min-h-screen bg-[var(--a-bg)] text-[var(--a-text)]", profile.theme === "dark" && "admin-dark", profile.prefs.compactTables && "admin-compact")}>
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 bg-deep lg:block">{sidebar}</aside>
      {open && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-black/50" onClick={() => setOpen(false)} />
          <aside className="absolute inset-y-0 left-0 w-72 bg-deep shadow-2xl">{sidebar}</aside>
        </div>
      )}
      <div className="lg:pl-64">
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between gap-3 border-b border-[var(--a-border)] bg-[var(--a-surface)]/95 px-4 backdrop-blur md:px-6">
          <div className="flex items-center gap-3">
            <button className="grid h-9 w-9 place-items-center rounded lg:hidden" aria-label={open ? "Close menu" : "Open menu"} onClick={() => setOpen((v) => !v)}>{open ? <X size={20} /> : <Menu size={20} />}</button>
            <p className="hidden font-sans text-xs text-[var(--a-muted)] sm:block">Developed by <a href="https://syed-m-tayyab-portfolio.netlify.app/" target="_blank" rel="noopener noreferrer" className="font-semibold underline underline-offset-2 hover:text-[var(--a-text)]">Syed Muhammad Tayyab</a></p>
          </div>
          <div className="flex items-center gap-3">
            <SaveStatus />
            <Link href="/" target="_blank" className="hidden items-center gap-1.5 rounded border border-[var(--a-border)] px-3 py-1.5 font-sans text-xs hover:border-mid md:inline-flex"><ExternalLink size={13} /> Live site</Link>
            <Link href="/PML!@dm!n73/settings" className="flex items-center gap-2">
              <span className="grid h-8 w-8 place-items-center rounded-full bg-deep font-sans text-xs font-bold text-gold-light">{profile.displayName.slice(0, 1).toUpperCase()}</span>
              <span className="hidden text-left leading-tight sm:block">
                <span className="block font-sans text-xs font-semibold">{profile.displayName}</span>
                <span className="block font-sans text-[0.65rem] text-[var(--a-muted)]">{ROLE_LABELS[profile.role]}</span>
              </span>
            </Link>
          </div>
        </header>
        <main id="main" className="mx-auto max-w-[1400px] p-4 md:p-6 lg:p-8">{children}</main>
      </div>
    </div>
  );
}
