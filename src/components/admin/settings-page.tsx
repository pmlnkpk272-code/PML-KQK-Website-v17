"use client";

import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Check, Download, HardDriveUpload, KeyRound, LogOut, Moon, MonitorSmartphone, ShieldCheck, ShieldAlert, Sun, Upload, X } from "lucide-react";
import type { AdminProfile } from "@/lib/data/types";
import { useProfile } from "@/lib/data/hooks";
import { saveSingleton } from "@/lib/data/repository";
import { reloadAdminData } from "@/lib/data/sync";
import { logout } from "@/lib/auth/session";
import { ROLE_LABELS, ROLE_PERMISSIONS, type Permission } from "@/lib/auth/permissions";
import { api, ApiError } from "@/lib/api/client";
import { compressImage, getLegacyMedia, isMediaRef, uploadBlob } from "@/lib/storage/media";
import { Card, Notice, PageHeader } from "./ui";
import { Button, SelectField, TextField, Toggle } from "@/components/ui/primitives";
import { useConfirm, useToast } from "@/components/ui/feedback";
import { cn } from "@/lib/utils";

const ALL_PERMS = ROLE_PERMISSIONS.admin;

/* ── Password strength (same rules as the server) ──────────────── */
function strength(pw: string) {
  const classes = [/[a-z]/, /[A-Z]/, /\d/, /[^A-Za-z0-9]/].filter((re) => re.test(pw)).length;
  return pw.length >= 14 && classes >= 3 ? 3 : pw.length >= 10 && classes >= 3 ? 2 : pw.length ? 1 : 0;
}

/* ── Content saved in this browser by versions 1–15 ────────────── */
const LEGACY_PREFIX = "pmlkqk:v1:";
const LEGACY_KEYS = ["settings", "pages", "leaders", "history", "news", "media", "social", "policies", "publications", "wings", "applications", "messages", "talent", "views"];
function readLegacy(): Record<string, unknown> | null {
  try {
    const out: Record<string, unknown> = {};
    for (const k of LEGACY_KEYS) {
      const raw = localStorage.getItem(LEGACY_PREFIX + k);
      if (raw) out[k] = JSON.parse(raw);
    }
    return Object.keys(out).length ? out : null;
  } catch {
    return null;
  }
}

/** Uploads every `media:` file the old version kept in this browser and swaps in the new URLs. */
async function uploadLegacyFiles(data: unknown, onProgress: (n: number) => void) {
  const refs = new Set<string>();
  const names = new Map<string, string>();
  const walk = (v: unknown) => {
    if (typeof v === "string" && isMediaRef(v)) refs.add(v);
    else if (Array.isArray(v)) v.forEach(walk);
    else if (v && typeof v === "object") {
      const o = v as Record<string, unknown>;
      if (typeof o.ref === "string" && isMediaRef(o.ref) && typeof o.name === "string") names.set(o.ref, o.name);
      Object.values(o).forEach(walk);
    }
  };
  walk(data);
  const map = new Map<string, string>();
  let done = 0;
  for (const ref of refs) {
    const blob = await getLegacyMedia(ref);
    let url = "";
    if (blob) {
      try {
        const name = (names.get(ref) || "imported").replace(/[^\w.-]+/g, "-").slice(-80);
        if (names.has(ref)) url = await uploadBlob(blob, `docs/${/\.\w{2,5}$/.test(name) ? name : name + ".pdf"}`, "doc");
        else if (blob.type.startsWith("image/")) {
          const img = blob.type === "image/gif" ? blob : await compressImage(blob);
          url = await uploadBlob(img, `images/imported.${img.type === "image/gif" ? "gif" : "webp"}`, "image");
        } else if (blob.type.startsWith("video/")) url = await uploadBlob(blob, `videos/imported.${blob.type.includes("webm") ? "webm" : "mp4"}`, "video");
        else url = await uploadBlob(blob, "docs/imported.pdf", "doc");
      } catch {
        url = "";
      }
    }
    map.set(ref, url);
    onProgress(++done);
  }
  const replace = (v: unknown): unknown => {
    if (typeof v === "string" && isMediaRef(v)) return map.get(v) ?? "";
    if (Array.isArray(v)) return v.map(replace);
    if (v && typeof v === "object") return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, replace(x)]));
    return v;
  };
  return { data: replace(data) as Record<string, unknown>, files: refs.size };
}

interface Security {
  events: { at: string; username: string; success: boolean; reason: string; device: string; network: string }[];
  sessions: { current: boolean; createdAt: string; lastSeen: string; device: string; network: string }[];
  twoFactor: boolean;
}
const REASONS: Record<string, string> = {
  password: "Signed in", "password+2fa": "Signed in with 2-step code", "wrong-password": "Wrong password", "wrong-password-locked": "Wrong password — locked",
  locked: "Blocked (locked)", "ip-limit": "Blocked (too many tries)", "wrong-2fa-code": "Wrong 2-step code", "password-changed": "Password changed",
};
const when = (iso: string) => new Date(iso).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });

export function SettingsAdmin() {
  const profile = useProfile();
  const toast = useToast();
  const confirm = useConfirm();
  const router = useRouter();
  const fileRef = useRef<HTMLInputElement>(null);
  const [p, setP] = useState({ displayName: profile.displayName, email: profile.email });
  const [pw, setPw] = useState({ current: "", next: "", confirm: "" });
  const [pwErr, setPwErr] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [sec, setSec] = useState<Security | null>(null);
  const [setup, setSetup] = useState<{ qr: string; secret: string } | null>(null);
  const [code, setCode] = useState("");
  const [disablePw, setDisablePw] = useState("");
  const [legacy, setLegacy] = useState<Record<string, unknown> | null>(null);
  const [importing, setImporting] = useState("");

  const loadSecurity = useCallback(() => { api.get<Security>("/api/v1/admin/security").then(setSec).catch(() => {}); }, []);
  useEffect(() => { loadSecurity(); setLegacy(readLegacy()); }, [loadSecurity]);

  const saveProfile = (patch: Partial<AdminProfile>, msg: string) => {
    const res = saveSingleton("profile", { ...profile, ...patch }, "Admin profile");
    if (res.ok) toast(msg);
    else toast(res.message, "error");
  };

  async function changePassword(e: FormEvent) {
    e.preventDefault();
    const errs: Record<string, string> = {};
    if (!pw.current) errs.current = "Enter your current password.";
    if (strength(pw.next) < 2) errs.next = "Use at least 10 characters and mix three of: lowercase, uppercase, numbers, symbols.";
    if (pw.next !== pw.confirm) errs.confirm = "Passwords do not match.";
    setPwErr(errs);
    if (Object.keys(errs).length) return;
    setBusy(true);
    try {
      await api.post("/api/v1/admin/password", { current: pw.current, next: pw.next });
      setPw({ current: "", next: "", confirm: "" });
      toast("Password changed. Other devices have been signed out.");
      loadSecurity();
    } catch (err) {
      if (err instanceof ApiError) setPwErr(err.fieldErrors);
      toast(err instanceof Error ? err.message : "Could not change the password.", "error");
    } finally {
      setBusy(false);
    }
  }

  async function twoFa(action: "setup" | "enable" | "disable") {
    try {
      if (action === "setup") return setSetup(await api.post<{ qr: string; secret: string }>("/api/v1/admin/2fa", { action }));
      if (action === "enable") {
        await api.post("/api/v1/admin/2fa", { action, code });
        setSetup(null);
        setCode("");
        toast("Two-step verification is on. You'll need your authenticator app to sign in.");
      } else {
        await api.post("/api/v1/admin/2fa", { action, password: disablePw });
        setDisablePw("");
        toast("Two-step verification is off.");
      }
      loadSecurity();
      await reloadAdminData();
    } catch (err) {
      toast(err instanceof Error ? err.message : "Something went wrong.", "error");
    }
  }

  async function endOthers() {
    if (!(await confirm({ title: "Sign out all other devices?", text: "Anyone signed in to the dashboard on another browser will have to sign in again.", confirmLabel: "Sign them out" }))) return;
    await api.del("/api/v1/admin/security").then(() => { toast("Other devices signed out."); loadSecurity(); }).catch((e) => toast(e.message, "error"));
  }

  async function importBackup(file?: File) {
    if (!file) return;
    try {
      const json = JSON.parse(await file.text());
      if (!(await confirm({ title: "Restore this backup?", text: "Website content (settings, pages, leaders, news, media, manifesto…) will be replaced by the backup for every visitor. Applications and messages are not affected.", confirmLabel: "Restore", danger: true }))) return;
      await api.post("/api/v1/admin/backup", json);
      await reloadAdminData();
      toast("Backup restored");
    } catch (e) {
      toast(e instanceof Error ? e.message : "Restore failed", "error");
    } finally {
      if (fileRef.current) fileRef.current.value = "";
    }
  }

  async function importLegacy() {
    if (!legacy) return;
    if (!(await confirm({
      title: "Publish the content saved in this browser?",
      text: "The earlier version of the website saved your edits only in this browser. This uploads them — with their pictures and files — to the server, replacing the matching website content for every visitor. Applications, messages and talent entries saved here are added.",
      confirmLabel: "Upload to server",
    }))) return;
    try {
      setImporting("Uploading files…");
      const { data, files } = await uploadLegacyFiles(legacy, (n) => setImporting(`Uploading files… ${n}`));
      setImporting("Saving content…");
      const r = await api.post<{ content: string[]; people: number }>("/api/v1/admin/import-browser", data);
      await reloadAdminData();
      localStorage.setItem("pmlkqk:imported", new Date().toISOString());
      toast(`Done: ${r.content.length} content groups, ${files} files and ${r.people} applications/messages are now on the server.`);
    } catch (e) {
      toast(e instanceof Error ? e.message : "Import failed", "error");
    } finally {
      setImporting("");
    }
  }

  async function clearLegacy() {
    if (!(await confirm({ title: "Remove the old copy from this browser?", text: "Only do this after the content is on the server. The live website is not affected.", confirmLabel: "Remove", danger: true }))) return;
    for (const k of Object.keys(localStorage)) if (k.startsWith("pmlkqk:v1:")) localStorage.removeItem(k);
    try { indexedDB.deleteDatabase("pmlkqk-media"); } catch { /* ignore */ }
    setLegacy(null);
    toast("Old browser copy removed");
  }

  const st = strength(pw.next);
  return (
    <div>
      <PageHeader title="Settings" text="Your profile, password, sign-in security, theme and data tools." actions={<Button variant="outline" icon={<LogOut size={15} />} onClick={async () => { await logout(); router.push("/PML!@dm!n73"); }}>Log out</Button>} />
      <div className="grid gap-6 xl:grid-cols-2">
        {legacy && (
          <Card title={<span className="flex items-center gap-2"><HardDriveUpload size={16} /> Content saved in this browser</span>} className="xl:col-span-2">
            <Notice tone="warn">
              This browser still holds content saved by the earlier version of the website ({Object.keys(legacy).filter((k) => k !== "views").join(", ")}). Upload it once to publish it for every visitor; after that you can remove the old copy.
            </Notice>
            <div className="mt-4 flex flex-wrap gap-3">
              <Button icon={<Upload size={15} />} loading={!!importing} onClick={() => void importLegacy()}>{importing || "Upload to server"}</Button>
              <Button variant="outline" onClick={() => void clearLegacy()}>Remove old copy</Button>
            </div>
          </Card>
        )}
        <Card title="Profile">
          <form className="grid gap-4 sm:grid-cols-2" onSubmit={(e) => { e.preventDefault(); if (p.displayName.trim().length < 2) return toast("Display name is required", "error"); saveProfile({ displayName: p.displayName.trim(), email: p.email.trim() }, "Profile saved"); }}>
            <TextField label="Display name" value={p.displayName} onChange={(e) => setP({ ...p, displayName: e.target.value })} />
            <TextField label="Email" type="email" value={p.email} onChange={(e) => setP({ ...p, email: e.target.value })} />
            <TextField label="Username" value={profile.username} disabled />
            <TextField label="Role" value={ROLE_LABELS[profile.role]} disabled />
            <div className="sm:col-span-2"><Button type="submit">Save profile</Button></div>
          </form>
        </Card>
        <Card title={<span className="flex items-center gap-2"><KeyRound size={16} /> Change password</span>}>
          <form className="grid gap-4" onSubmit={changePassword}>
            <TextField label="Current password" type="password" autoComplete="current-password" value={pw.current} onChange={(e) => setPw({ ...pw, current: e.target.value })} error={pwErr.current} />
            <div className="grid gap-4 sm:grid-cols-2">
              <TextField label="New password" type="password" autoComplete="new-password" value={pw.next} onChange={(e) => setPw({ ...pw, next: e.target.value })} error={pwErr.next} />
              <TextField label="Confirm new password" type="password" autoComplete="new-password" value={pw.confirm} onChange={(e) => setPw({ ...pw, confirm: e.target.value })} error={pwErr.confirm} />
            </div>
            {pw.next && (
              <div className="flex items-center gap-2 text-xs">
                <div className="flex flex-1 gap-1">{[1, 2, 3].map((i) => <span key={i} className={cn("h-1.5 flex-1 rounded", st >= i ? (st === 3 ? "bg-[#1e8449]" : st === 2 ? "bg-[#c8993a]" : "bg-[#c0392b]") : "bg-[var(--a-border)]")} />)}</div>
                <span className="w-16 text-[var(--a-muted)]">{["", "Weak", "Good", "Strong"][st]}</span>
              </div>
            )}
            <p className="text-xs text-[var(--a-muted)]">At least 10 characters, mixing three of: lowercase, uppercase, numbers, symbols. Changing it signs out every other device.</p>
            <div><Button type="submit" loading={busy}>Update password</Button></div>
          </form>
        </Card>

        <Card title={<span className="flex items-center gap-2"><ShieldCheck size={16} /> Two-step verification</span>}>
          {sec?.twoFactor ? (
            <div className="space-y-4">
              <p className="flex items-center gap-2 text-sm font-semibold text-[#1e8449]"><ShieldCheck size={16} /> On — a code from your authenticator app is needed at every sign-in.</p>
              <div className="flex flex-wrap items-end gap-3">
                <TextField label="Password to turn it off" type="password" autoComplete="current-password" value={disablePw} onChange={(e) => setDisablePw(e.target.value)} />
                <Button variant="outline" disabled={!disablePw} onClick={() => void twoFa("disable")}>Turn off</Button>
              </div>
            </div>
          ) : setup ? (
            <div className="grid gap-4 sm:grid-cols-[auto_1fr]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={setup.qr} alt="QR code for your authenticator app" width={180} height={180} className="rounded border border-[var(--a-border)] bg-white" />
              <div className="space-y-3 text-sm">
                <p>1. Open Google Authenticator, Microsoft Authenticator or a similar app and scan this code.</p>
                <p className="text-xs text-[var(--a-muted)]">Can&apos;t scan? Enter this key: <code className="select-all break-all font-mono">{setup.secret}</code></p>
                <p>2. Type the 6-digit code the app shows:</p>
                <div className="flex gap-2">
                  <input className="input w-36 text-center font-mono text-lg tracking-[0.3em]" inputMode="numeric" maxLength={6} value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))} aria-label="Verification code" />
                  <Button disabled={code.length !== 6} onClick={() => void twoFa("enable")}>Turn on</Button>
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <p className="flex items-center gap-2 text-sm text-[var(--a-muted)]"><ShieldAlert size={16} className="text-[#c8993a]" /> Off. Strongly recommended: even if someone learns the password, they cannot sign in without your phone.</p>
              <Button icon={<ShieldCheck size={15} />} onClick={() => void twoFa("setup")}>Set up with an authenticator app</Button>
            </div>
          )}
        </Card>

        <Card title={<span className="flex items-center gap-2"><MonitorSmartphone size={16} /> Signed-in devices & sign-in history</span>} actions={sec && sec.sessions.length > 1 ? <Button size="sm" variant="outline" onClick={() => void endOthers()}>Sign out other devices</Button> : undefined}>
          {!sec ? <p className="text-sm text-[var(--a-muted)]">Loading…</p> : (
            <div className="space-y-4">
              <ul className="space-y-1.5 text-sm">
                {sec.sessions.map((s, i) => (
                  <li key={i} className="flex justify-between gap-3 rounded border border-[var(--a-border)] px-3 py-2">
                    <span>{s.device}{s.current && <span className="ml-2 rounded-full bg-[#eafaf1] px-2 py-0.5 text-[0.65rem] font-bold text-[#1e8449]">This device</span>}</span>
                    <span className="text-xs text-[var(--a-muted)]">active {when(s.lastSeen)}</span>
                  </li>
                ))}
              </ul>
              <div className="thin-scroll max-h-56 overflow-y-auto">
                <table className="w-full text-left text-xs">
                  <thead><tr className="text-[var(--a-muted)]"><th className="py-1.5">When</th><th>Result</th><th>Device</th><th>Network</th></tr></thead>
                  <tbody className="divide-y divide-[var(--a-border)]">
                    {sec.events.map((e, i) => (
                      <tr key={i}>
                        <td className="py-1.5 pr-2">{when(e.at)}</td>
                        <td className={cn("pr-2 font-semibold", e.success ? "text-[#1e8449]" : "text-[#c0392b]")}>{REASONS[e.reason] ?? e.reason}</td>
                        <td className="pr-2">{e.device}</td>
                        <td className="font-mono text-[var(--a-muted)]">{e.network}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p className="text-xs text-[var(--a-muted)]">Networks are shown as anonymous codes. After 5 wrong passwords, sign-in is locked for 15 minutes (longer if it repeats).</p>
            </div>
          )}
        </Card>

        <Card title="Theme & dashboard preferences">
          <div className="space-y-5">
            <div>
              <span className="label">Dashboard theme</span>
              <div className="mt-2 flex gap-2">
                {(["light", "dark"] as const).map((t) => (
                  <button key={t} onClick={() => saveProfile({ theme: t }, `${t === "dark" ? "Dark" : "Light"} theme enabled`)} aria-pressed={profile.theme === t} className={cn("flex items-center gap-2 rounded-md border-2 px-4 py-2.5 text-sm font-semibold capitalize", profile.theme === t ? "border-gold bg-gold-pale text-deep" : "border-[var(--a-border)]")}>
                    {t === "light" ? <Sun size={16} /> : <Moon size={16} />} {t}
                  </button>
                ))}
              </div>
            </div>
            {([
              ["compactTables", "Compact tables", "Denser rows in data tables."],
              ["showActivity", "Show activity feed", "Display recent activity on the dashboard."],
            ] as const).map(([k, l, t]) => (
              <div key={k} className="flex items-center justify-between gap-4">
                <div><p className="text-sm font-semibold">{l}</p><p className="text-xs text-[var(--a-muted)]">{t}</p></div>
                <Toggle checked={profile.prefs[k]} onChange={(v) => saveProfile({ prefs: { ...profile.prefs, [k]: v } }, "Preference saved")} label={l} />
              </div>
            ))}
            <SelectField label="Landing page after login" value={profile.prefs.landing} onChange={(e) => saveProfile({ prefs: { ...profile.prefs, landing: e.target.value } }, "Preference saved")} options={[{ value: "/PML!@dm!n73", label: "Dashboard" }, { value: "/PML!@dm!n73/members", label: "Membership" }, { value: "/PML!@dm!n73/news", label: "News" }]} />
          </div>
        </Card>

        <Card title="Roles & permissions">
          <div className="thin-scroll overflow-x-auto">
            <table className="w-full min-w-[420px] text-left text-xs">
              <thead><tr className="text-[var(--a-muted)]"><th className="py-2">Permission</th>{(Object.keys(ROLE_LABELS) as (keyof typeof ROLE_LABELS)[]).map((r) => <th key={r} className="py-2 text-center">{ROLE_LABELS[r]}</th>)}</tr></thead>
              <tbody className="divide-y divide-[var(--a-border)]">
                {ALL_PERMS.map((perm: Permission) => (
                  <tr key={perm}>
                    <td className="py-1.5 font-mono">{perm}</td>
                    {(Object.keys(ROLE_PERMISSIONS) as (keyof typeof ROLE_PERMISSIONS)[]).map((r) => (
                      <td key={r} className="py-1.5 text-center">{ROLE_PERMISSIONS[r].includes(perm) ? <Check size={14} className="mx-auto text-[#1e8449]" /> : <X size={14} className="mx-auto text-[var(--a-muted)] opacity-50" />}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-3 text-xs text-[var(--a-muted)]">The site currently has one administrator account. This matrix is ready for adding editor accounts later.</p>
        </Card>

        <Card title="Backup" className="xl:col-span-2">
          <div className="flex flex-wrap items-center gap-3">
            <Button variant="outline" icon={<Download size={15} />} onClick={() => { window.location.href = "/api/v1/admin/backup"; }}>Download content backup (JSON)</Button>
            <Button variant="outline" icon={<Upload size={15} />} onClick={() => fileRef.current?.click()}>Restore from backup</Button>
            <input ref={fileRef} type="file" accept="application/json" hidden onChange={(e) => void importBackup(e.target.files?.[0])} />
          </div>
          <p className="mt-3 text-xs text-[var(--a-muted)]">The backup holds website content (settings, pages, leaders, history, news, media, social posts, manifesto, publications, wings). Personal data from applications and messages is not included and never leaves the encrypted database. Uploaded files stay in file storage.</p>
        </Card>
      </div>
    </div>
  );
}
