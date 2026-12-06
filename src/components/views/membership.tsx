"use client";

import { t } from "@/lib/i18n";
import { useRef, useState, type FormEvent } from "react";
import { motion } from "framer-motion";
import { Camera, CheckCircle2, ClipboardList, Copy, Info, Search, ShieldCheck } from "lucide-react";
import { MEMBERSHIP_CATEGORIES, type ApplicationStatus } from "@/lib/data/types";
import { formatCnic } from "@/lib/data/validation";
import { EDUCATION_OPTIONS as EDUCATION, GENDER_OPTIONS as GENDER, OCCUPATION_OPTIONS as OCCUPATION, PROVINCE_OPTIONS as PROVINCES, validateApplication } from "@/lib/data/membership-rules";
import { photoToDataUrl } from "@/lib/storage/media";
import { api, ApiError } from "@/lib/api/client";
import { useSettingsL } from "@/lib/data/hooks";
import { PageHero } from "@/components/site/blocks";
import { Button, SelectField, TextArea, TextField, StatusBadge } from "@/components/ui/primitives";
import { MediaImg } from "@/components/ui/media";
import { useToast } from "@/components/ui/feedback";
import { Reveal } from "@/components/ui/motion";
import { IMG } from "@/lib/data/seed";
import { cn, formatDate } from "@/lib/utils";

const DISTRICTS: Record<string, string[]> = {
  Punjab: ["Lahore", "Rawalpindi", "Faisalabad", "Multan", "Gujranwala", "Sialkot", "Bahawalpur", "Sargodha", "Dera Ghazi Khan", "Attock", "Jhelum", "Chakwal"],
  Sindh: ["Karachi", "Hyderabad", "Sukkur", "Larkana", "Mirpurkhas", "Nawabshah"],
  "Khyber Pakhtunkhwa": ["Peshawar", "Mardan", "Abbottabad", "Swat", "Kohat", "Dera Ismail Khan", "Mansehra"],
  Balochistan: ["Quetta", "Gwadar", "Turbat", "Khuzdar", "Sibi"],
  "Islamabad Capital Territory": ["Islamabad"],
  "Gilgit-Baltistan": ["Gilgit", "Skardu", "Hunza", "Ghizer"],
  "Azad Jammu & Kashmir": ["Muzaffarabad", "Mirpur", "Rawalakot", "Kotli", "Bagh"],
};

const EMPTY = {
  fullName: "", guardianName: "", dob: "", gender: "", cnic: "", phone: "", email: "",
  province: "", district: "", city: "", address: "", education: "", occupation: "", category: "General Member",
  photo: "", declaration: false,
};
type Form = typeof EMPTY;

function validate(f: Form) {
  return validateApplication(f, MEMBERSHIP_CATEGORIES as unknown as string[]);
}


function Section({ n, title, children }: { n: number; title: string; children: React.ReactNode }) {
  return (
    <fieldset className="mb-9">
      <legend className="mb-5 flex w-full items-center gap-3 border-b-[1.5px] border-gold-pale pb-2.5 font-display text-lg text-mid">
        <span className="grid h-7 w-7 place-items-center rounded-full bg-gold font-sans text-xs font-bold text-deep">{n}</span>
        {title}
      </legend>
      {children}
    </fieldset>
  );
}

export function MembershipView() {
  const s = useSettingsL();
  const toast = useToast();
  const [f, setF] = useState<Form>(EMPTY);
  const [errors, setErrors] = useState<Partial<Record<keyof Form, string>>>({});
  const [busy, setBusy] = useState(false);
  const [photoBusy, setPhotoBusy] = useState(false);
  const [done, setDone] = useState<{ applicationId: string } | null>(null);
  const [startedAt] = useState(() => Date.now());
  const [website, setWebsite] = useState(""); // hidden field: only bots fill it
  const fileRef = useRef<HTMLInputElement>(null);
  const formTop = useRef<HTMLDivElement>(null);

  const set = <K extends keyof Form>(k: K, v: Form[K]) => {
    setF((x) => ({ ...x, [k]: v }));
    if (errors[k]) setErrors((e) => ({ ...e, [k]: undefined }));
  };
  const bind = (k: keyof Form) => ({ value: f[k] as string, onChange: (e: { target: { value: string } }) => set(k, e.target.value as never), error: errors[k] && t(errors[k]!) });

  async function onPhoto(file?: File) {
    if (!file) return;
    if (file.size > 3 * 1024 * 1024) return setErrors((e) => ({ ...e, photo: "Photo must be under 3 MB." }));
    setPhotoBusy(true);
    try {
      set("photo", await photoToDataUrl(file));
    } catch (err) {
      setErrors((e) => ({ ...e, photo: err instanceof Error ? err.message : "Upload failed." }));
    } finally {
      setPhotoBusy(false);
    }
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    const errs = validate(f);
    setErrors(errs);
    if (Object.keys(errs).length) {
      toast(t("Please complete the highlighted fields."), "error");
      formTop.current?.scrollIntoView({ behavior: "smooth", block: "start" });
      return;
    }
    setBusy(true);
    try {
      const r = await api.post<{ applicationId: string }>("/api/v1/apply", { ...f, website, startedAt });
      setDone(r);
      setF(EMPTY);
      toast(t("Application submitted successfully!"));
      formTop.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    } catch (err) {
      if (err instanceof ApiError && Object.keys(err.fieldErrors).length) setErrors(err.fieldErrors as typeof errs);
      toast(err instanceof Error ? t(err.message) : t("Could not submit the application."), "error");
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <PageHero eyebrow={t("Membership")} title={t("Join the Movement")} text={t("Be part of the change. Register as a member and help build a stronger, prosperous Pakistan.")} image={IMG.flagMountain} />
      <section className="bg-geometric py-16 md:py-24">
        <div ref={formTop} className="mx-auto grid max-w-6xl scroll-mt-28 gap-8 px-4 sm:px-6 lg:grid-cols-[1fr_300px]">
          <div className="overflow-hidden rounded-[var(--radius)] border border-line bg-white shadow-[0_4px_32px_rgba(10,61,31,.18)]">
            <div className="flex items-center gap-3 border-b-2 border-gold bg-deep px-6 py-4 sm:px-8">
              {s.logo ? <MediaImg src={s.logo} alt="" className="h-10 w-10 object-contain" /> : <span className="grid h-9 w-9 place-items-center rounded-full bg-gold text-deep"><ClipboardList size={17} /></span>}
              <h2 className="font-display text-lg text-white sm:text-xl">{t("Official Membership Application Form")}</h2>
            </div>
            {done ? (
              <motion.div initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }} className="px-6 py-14 text-center sm:px-10">
                <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: "spring", stiffness: 260, damping: 14 }} className="mx-auto grid h-20 w-20 place-items-center rounded-full bg-[#eafaf1] text-[#1e8449]">
                  <CheckCircle2 size={44} />
                </motion.div>
                <h3 className="mt-5 font-display text-3xl text-deep">{t("Application Submitted!")}</h3>
                <p className="mx-auto mt-3 max-w-md font-serif text-lg leading-relaxed text-ink-mid">{t("Your membership application has been received. The party secretariat will review it shortly. Please save your Application ID for tracking:")}</p>
                <div className="mt-5 inline-flex items-center gap-3 rounded border-[1.5px] border-gold bg-gold-pale px-5 py-2.5 font-mono text-lg tracking-widest text-deep">
                  {done.applicationId}
                  <button aria-label={t("Copy application ID")} onClick={() => { void navigator.clipboard?.writeText(done.applicationId); toast(t("Application ID copied")); }} className="text-mid hover:text-deep"><Copy size={16} /></button>
                </div>
                <div className="mt-8 flex flex-wrap justify-center gap-3">
                  <Button variant="outline" onClick={() => setDone(null)}>{t("Submit another application")}</Button>
                  <Button onClick={() => document.getElementById("track")?.scrollIntoView({ behavior: "smooth" })}>{t("Track status")}</Button>
                </div>
              </motion.div>
            ) : (
              <form onSubmit={submit} noValidate className="px-5 py-7 sm:px-8">
                <div className="mb-8 flex gap-3 rounded border border-gold/50 bg-gold-pale/60 p-4 font-sans text-[0.8rem] leading-relaxed text-ink-mid">
                  <Info size={18} className="mt-0.5 shrink-0 text-gold" />
                  <p><strong className="text-deep">{t("Your privacy:")}</strong> {t("your details are sent over a secure connection and stored encrypted. Only the party secretariat can see them. Your full CNIC number is never stored.")}</p>
                </div>

                <div aria-hidden className="absolute -left-[9999px] h-px w-px overflow-hidden">
                  <label>Website<input tabIndex={-1} autoComplete="off" value={website} onChange={(e) => setWebsite(e.target.value)} /></label>
                </div>
                <Section n={1} title={t("Personal Information")}>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <TextField label={t("Full Name")} required placeholder={t("e.g. Muhammad Ali")} autoComplete="name" {...bind("fullName")} />
                    <TextField label={t("Father's / Guardian's Name")} required placeholder={t("e.g. Muhammad Khan")} {...bind("guardianName")} />
                    <TextField label={t("Date of Birth")} type="date" required max={new Date().toISOString().slice(0, 10)} {...bind("dob")} />
                    <SelectField label={t("Gender")} required options={GENDER.map((x) => ({ value: x, label: t(x) }))} placeholder={t("— Select Gender —")} {...bind("gender")} />
                    <TextField label={t("CNIC Number")} required placeholder={t("XXXXX-XXXXXXX-X")} inputMode="numeric" maxLength={15} value={f.cnic} onChange={(e) => set("cnic", formatCnic(e.target.value))} error={errors.cnic && t(errors.cnic)} hint={t("13 digits — dashes are added automatically")} />
                    <SelectField label={t("Membership Category")} required options={MEMBERSHIP_CATEGORIES.map((x) => ({ value: x, label: t(x) }))} {...bind("category")} />
                  </div>
                </Section>

                <Section n={2} title={t("Contact Information")}>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <TextField label={t("Phone Number")} type="tel" required placeholder={t("03XX-XXXXXXX")} autoComplete="tel" {...bind("phone")} />
                    <TextField label={t("Email")} type="email" placeholder={t("you@example.com")} autoComplete="email" {...bind("email")} />
                    <SelectField label={t("Province")} required options={PROVINCES.map((x) => ({ value: x, label: t(x) }))} placeholder={t("— Select Province —")} value={f.province} error={errors.province && t(errors.province)} onChange={(e) => { set("province", e.target.value); set("district", ""); }} />
                    <div>
                      <TextField label={t("District")} required placeholder={f.province ? "Start typing…" : "Select province first"} list="district-list" {...bind("district")} />
                      <datalist id="district-list">{(DISTRICTS[f.province] ?? []).map((d) => <option key={d} value={d} />)}</datalist>
                    </div>
                    <TextField label={t("City")} required placeholder={t("e.g. Islamabad")} autoComplete="address-level2" {...bind("city")} />
                    <div className="hidden sm:block" />
                    <TextArea className="sm:col-span-2" label={t("Complete Address")} required rows={2} placeholder={t("House, street, area, city…")} autoComplete="street-address" {...bind("address")} />
                  </div>
                </Section>

                <Section n={3} title={t("Professional Background")}>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <SelectField label={t("Education")} required options={EDUCATION.map((x) => ({ value: x, label: t(x) }))} placeholder={t("— Select —")} {...bind("education")} />
                    <SelectField label={t("Occupation")} required options={OCCUPATION.map((x) => ({ value: x, label: t(x) }))} placeholder={t("— Select —")} {...bind("occupation")} />
                  </div>
                </Section>

                <Section n={4} title={t("Passport-Size Photograph")}>
                  <div className={cn("flex flex-col items-center gap-5 rounded border-2 border-dashed p-6 text-center sm:flex-row sm:text-left", errors.photo ? "border-danger" : "border-line bg-cream")}>
                    <div className="grid h-[118px] w-24 shrink-0 place-items-center overflow-hidden rounded border-2 border-gold bg-white">
                      {f.photo ? <MediaImg src={f.photo} alt="Your photograph preview" className="h-full w-full object-cover" /> : <Camera className="text-ink-soft" />}
                    </div>
                    <div>
                      <p className="font-sans text-sm text-ink-mid">{t("Upload a recent passport-size photograph with a plain background.")}</p>
                      <p className="font-sans text-xs text-ink-soft">{t("JPEG / PNG / WEBP · Max 3 MB")}</p>
                      <div className="mt-3 flex justify-center gap-2 sm:justify-start">
                        <Button size="sm" variant="outline" loading={photoBusy} onClick={() => fileRef.current?.click()}>{f.photo ? t("Change photo") : t("Choose photo")}</Button>
                        {f.photo && <Button size="sm" variant="ghost" onClick={() => set("photo", "")}>{t("Remove")}</Button>}
                      </div>
                      {errors.photo && <p role="alert" className="mt-2 font-sans text-xs text-danger">{t(errors.photo)}</p>}
                    </div>
                    <input ref={fileRef} type="file" hidden accept="image/jpeg,image/png,image/webp" onChange={(e) => void onPhoto(e.target.files?.[0])} />
                  </div>
                </Section>

                <Section n={5} title={t("Declaration & Agreement")}>
                  <div className="rounded border border-line bg-gold-pale p-5 font-serif text-[1rem] leading-relaxed text-ink-mid">
                    {t("I solemnly declare that:")}
                    <ul className="mt-2 list-disc space-y-1 pl-5">
                      <li>{t("I am a Pakistani national and a registered voter.")}</li>
                      <li>{t("The information provided above is true and accurate to the best of my knowledge.")}</li>
                      <li>{t("I believe in the Constitution of Pakistan and the democratic process.")}</li>
                      <li>{t("I subscribe to the ideology and manifesto of")} {s.siteName}{t(".")}</li>
                      <li>{t("I have not been convicted of any criminal offence involving moral turpitude.")}</li>
                    </ul>
                  </div>
                  <label className="mt-4 flex cursor-pointer items-start gap-3">
                    <input type="checkbox" checked={f.declaration} onChange={(e) => set("declaration", e.target.checked)} className="mt-1 h-[18px] w-[18px] shrink-0 cursor-pointer accent-[var(--green-mid)]" aria-invalid={!!errors.declaration} />
                    <span className="font-serif text-[1.02rem]">{t("I agree to the above declaration and apply for membership of")} {s.shortName}{t(".")} <span className="text-danger">*</span></span>
                  </label>
                  {errors.declaration && <p role="alert" className="mt-1 font-sans text-xs text-danger">{t(errors.declaration)}</p>}
                </Section>

                <button type="submit" disabled={busy} className="relative w-full overflow-hidden rounded-[var(--radius)] bg-gradient-to-br from-mid to-deep py-4 font-display text-lg font-bold tracking-wide text-white shadow-[0_4px_16px_rgba(10,61,31,.35)] transition hover:-translate-y-px hover:shadow-[0_6px_22px_rgba(10,61,31,.45)] disabled:opacity-60">
                  {busy ? t("Submitting…") : `🕊️  ${t("Submit Membership Application")}`}
                </button>
              </form>
            )}
          </div>

          <aside className="space-y-6">
            <Reveal>
              <div className="rounded-md border border-line bg-white p-6">
                <ShieldCheck className="text-mid" />
                <h3 className="mt-3 font-display text-xl text-deep">{t("How it works")}</h3>
                <ol className="mt-3 space-y-3 font-sans text-sm text-ink-mid">
                  {["Complete the form and upload your photo.", "Receive your Application ID instantly.", "The secretariat reviews your application.", "Approved members receive a membership number."].map((x, i) => (
                    <li key={x} className="flex gap-3"><span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-gold-pale font-bold text-deep">{i + 1}</span>{t(x)}</li>
                  ))}
                </ol>
              </div>
            </Reveal>
            <Reveal delay={0.1}>
              <div className="rounded-md bg-deep p-6 text-gold-pale">
                <p className="eyebrow">{t("Need help?")}</p>
                <p className="mt-2 font-serif text-lg">{t("Call")} <span className="ltr inline-block">{s.contact.phone}</span></p>
                <p className="font-sans text-sm text-gold-pale/80">{s.contact.officeHours}</p>
              </div>
            </Reveal>
          </aside>
        </div>
        <StatusTracker />
      </section>
    </>
  );
}

interface StatusResult { applicationId: string; status: ApplicationStatus; createdAt: string; membershipNo: string | null; note: string | null }

function StatusTracker() {
  const [id, setId] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [result, setResult] = useState<StatusResult | null | "none">(null);
  async function check(e: FormEvent) {
    e.preventDefault();
    const term = id.trim().toUpperCase();
    if (!term) return;
    setBusy(true);
    setErr("");
    try {
      setResult(await api.post<StatusResult>("/api/v1/status", { applicationId: term }));
    } catch (e2) {
      if (e2 instanceof ApiError && e2.status === 404) setResult("none");
      else { setResult(null); setErr(e2 instanceof Error ? e2.message : "Could not check the status."); }
    } finally {
      setBusy(false);
    }
  }
  return (
    <div id="track" className="mx-auto mt-10 max-w-6xl scroll-mt-28 px-4 sm:px-6">
      <div className="rounded-[var(--radius)] border border-line bg-white p-6 shadow-[0_2px_12px_rgba(10,61,31,.14)] sm:p-8 lg:mr-[332px]">
        <h2 className="flex items-center gap-2 border-b-[1.5px] border-gold-pale pb-2.5 font-display text-lg text-mid"><span className="inline-block h-[18px] w-1 rounded bg-gold" /> {t("Track Your Application")}</h2>
        <form onSubmit={check} className="mt-5 flex flex-col gap-3 sm:flex-row">
          <label className="sr-only" htmlFor="track-id">{t("Application ID")}</label>
          <input id="track-id" className="input flex-1 font-mono uppercase" placeholder={t("PMLKQK-2026-XXXXXX")} value={id} onChange={(e) => setId(e.target.value)} />
          <Button type="submit" loading={busy} icon={<Search size={16} />}>{t("Check Status")}</Button>
        </form>
        {err && <p role="alert" className="mt-4 rounded border border-[#e74c3c] bg-[#fdf2f2] px-4 py-3 font-sans text-sm text-[#922b21]">{t(err)}</p>}
        {result === "none" && <p role="status" className="mt-4 rounded border border-[#e74c3c] bg-[#fdf2f2] px-4 py-3 font-sans text-sm text-[#922b21]">{t("No application found with this ID. Please check and try again.")}</p>}
        {result && result !== "none" && (
          <div role="status" className={cn("mt-4 rounded border px-4 py-3 font-sans text-sm", result.status === "approved" ? "border-[#27ae60] bg-[#eafaf1] text-[#1e8449]" : result.status === "rejected" ? "border-[#e74c3c] bg-[#fdf2f2] text-[#922b21]" : "border-[#f1c40f] bg-[#fef9e7] text-[#7d6608]")}>
            <div className="flex flex-wrap items-center gap-2"><strong className="font-mono">{result.applicationId}</strong> <StatusBadge status={result.status} /></div>
            <p className="mt-1">{t("Submitted")} {formatDate(result.createdAt)}{result.membershipNo ? ` · ${t("Membership No")}: ${result.membershipNo}` : ""}</p>
            {result.note && <p className="mt-1">{t("Note")}: {result.note}</p>}
          </div>
        )}
      </div>
    </div>
  );
}
