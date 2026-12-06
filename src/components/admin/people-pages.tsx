"use client";

import { useMemo, useState } from "react";
import { CircleCheck, CircleX, Download, Eye, Mail, MailOpen, Search, Trash2, Clock, Phone, Reply } from "lucide-react";
import type { ApplicationStatus, ContactMessage, MembershipApplication } from "@/lib/data/types";
import { useCollection } from "@/lib/data/hooks";
import { repos, logActivity } from "@/lib/data/repository";
import { Card, IconBtn, Notice, PageHeader, StatCard } from "./ui";
import { Button, EmptyState, Pagination, StatusBadge, TextArea } from "@/components/ui/primitives";
import { Modal, useConfirm, useToast } from "@/components/ui/feedback";
import { Portrait } from "@/components/ui/media";
import { csvCell, downloadText, formatDate, cn } from "@/lib/utils";

const PER_PAGE = 10;

/* ═══ MEMBERSHIP ════════════════════════════════════════════════ */
export function MembersAdmin() {
  const apps = useCollection("applications");
  const toast = useToast();
  const confirm = useConfirm();
  const [q, setQ] = useState("");
  const [status, setStatus] = useState<ApplicationStatus | "all">("all");
  const [province, setProvince] = useState("all");
  const [page, setPage] = useState(1);
  const [viewing, setViewing] = useState<string | null>(null);
  const [rejecting, setRejecting] = useState<MembershipApplication | null>(null);
  const [note, setNote] = useState("");

  const provinces = useMemo(() => Array.from(new Set(apps.map((a) => a.province))).sort(), [apps]);
  const filtered = useMemo(() => {
    const t = q.trim().toLowerCase();
    return apps
      .filter((a) => (status === "all" || a.status === status) && (province === "all" || a.province === province))
      .filter((a) => !t || [a.fullName, a.applicationId, a.phone, a.email, a.city, a.district, a.membershipNo ?? ""].join(" ").toLowerCase().includes(t))
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }, [apps, q, status, province]);
  const pages = Math.max(1, Math.ceil(filtered.length / PER_PAGE));
  const rows = filtered.slice((page - 1) * PER_PAGE, page * PER_PAGE);
  const current = apps.find((a) => a.id === viewing) ?? null;

  function nextMembershipNo() {
    const year = new Date().getFullYear();
    const prefix = `PML-KQK-${year}-`;
    const max = apps.filter((a) => a.membershipNo?.startsWith(prefix)).reduce((m, a) => Math.max(m, Number(a.membershipNo!.slice(prefix.length)) || 0), 0);
    return prefix + String(max + 1).padStart(4, "0");
  }

  function setAppStatus(a: MembershipApplication, s: ApplicationStatus, notes?: string) {
    const patch: Partial<MembershipApplication> = { status: s, reviewedAt: new Date().toISOString() };
    if (s === "approved") patch.membershipNo = a.membershipNo || nextMembershipNo();
    if (s !== "approved") patch.membershipNo = undefined;
    if (notes !== undefined) patch.notes = notes;
    const res = repos.applications.update(a.id, patch, { log: s === "approved" ? "approved" : s === "rejected" ? "rejected" : "marked pending" });
    if (res.ok) toast(s === "approved" ? `Approved — membership no. ${res.data.membershipNo}` : s === "rejected" ? "Application rejected" : "Status changed to pending");
    else toast(res.message, "error");
  }

  async function remove(a: MembershipApplication) {
    if (!(await confirm({ title: "Delete this application?", text: `${a.fullName} (${a.applicationId}) will be permanently removed.`, confirmLabel: "Delete", danger: true }))) return;
    const res = repos.applications.remove(a.id);
    if (res.ok) {
      toast("Application deleted");
      setViewing(null);
    }
  }

  function exportCsv() {
    const cols: [string, (a: MembershipApplication) => unknown][] = [
      ["Application ID", (a) => a.applicationId], ["Membership No", (a) => a.membershipNo ?? ""], ["Status", (a) => a.status],
      ["Full Name", (a) => a.fullName], ["Father/Guardian", (a) => a.guardianName], ["Date of Birth", (a) => a.dob], ["Gender", (a) => a.gender],
      ["CNIC (masked)", (a) => a.cnicMasked], ["Phone", (a) => a.phone], ["Email", (a) => a.email], ["Province", (a) => a.province],
      ["District", (a) => a.district], ["City", (a) => a.city], ["Address", (a) => a.address], ["Education", (a) => a.education],
      ["Occupation", (a) => a.occupation], ["Category", (a) => a.category], ["Submitted", (a) => a.createdAt], ["Reviewed", (a) => a.reviewedAt ?? ""], ["Notes", (a) => a.notes],
    ];
    const csv = [cols.map(([h]) => csvCell(h)).join(","), ...filtered.map((a) => cols.map(([, f]) => csvCell(f(a))).join(","))].join("\n");
    downloadText(`pmlkqk-applications-${new Date().toISOString().slice(0, 10)}.csv`, csv);
    logActivity("exported", "Applications", `${filtered.length} rows`);
    toast(`Exported ${filtered.length} application(s) to CSV`);
  }

  const count = (s: ApplicationStatus) => apps.filter((a) => a.status === s).length;

  return (
    <div>
      <PageHeader title="Membership Applications" text="Applications submitted on the public Membership page appear here automatically." actions={<Button variant="outline" icon={<Download size={15} />} onClick={exportCsv} disabled={!filtered.length}>Export CSV</Button>} />
      <div className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="All applications" value={apps.length} icon={<Mail size={18} />} tone="slate" />
        <StatCard label="Pending" value={count("pending")} icon={<Clock size={18} />} tone="amber" />
        <StatCard label="Approved" value={count("approved")} icon={<CircleCheck size={18} />} tone="green" />
        <StatCard label="Rejected" value={count("rejected")} icon={<CircleX size={18} />} tone="red" />
      </div>
      <div className="rounded-lg border border-[var(--a-border)] bg-[var(--a-surface)] shadow-sm">
        <div className="flex flex-col gap-3 border-b border-[var(--a-border)] p-3 md:flex-row">
          <label className="relative flex-1">
            <span className="sr-only">Search applicants</span>
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--a-muted)]" />
            <input className="input !py-2 !pl-9" placeholder="Search name, application ID, phone, city…" value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} />
          </label>
          <select aria-label="Status filter" className="input !w-auto !py-2" value={status} onChange={(e) => { setStatus(e.target.value as ApplicationStatus | "all"); setPage(1); }}>
            <option value="all">All statuses</option><option value="pending">Pending</option><option value="approved">Approved</option><option value="rejected">Rejected</option>
          </select>
          <select aria-label="Province filter" className="input !w-auto !py-2" value={province} onChange={(e) => { setProvince(e.target.value); setPage(1); }}>
            <option value="all">All provinces</option>
            {provinces.map((p) => <option key={p}>{p}</option>)}
          </select>
        </div>
        {rows.length ? (
          <div className="thin-scroll overflow-x-auto">
            <table className="w-full min-w-[860px] text-left text-sm">
              <thead className="bg-[var(--a-hover)] text-[0.7rem] uppercase tracking-wider text-[var(--a-muted)]">
                <tr>
                  <th className="px-4 py-3">Applicant</th><th className="px-4 py-3">Application ID</th><th className="px-4 py-3">Location</th>
                  <th className="px-4 py-3">Category</th><th className="px-4 py-3">Submitted</th><th className="px-4 py-3">Status</th><th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--a-border)]">
                {rows.map((a) => (
                  <tr key={a.id} className="hover:bg-[var(--a-hover)]">
                    <td className="px-4 py-3">
                      <button className="flex items-center gap-3 text-left" onClick={() => setViewing(a.id)}>
                        <Portrait src={a.photo} name={a.fullName} className="h-10 w-10 rounded-full" monogramClass="!text-xs" />
                        <span><span className="block font-semibold">{a.fullName}</span><span className="block text-xs text-[var(--a-muted)]">{a.phone}</span></span>
                      </button>
                    </td>
                    <td className="px-4 py-3 font-mono text-xs">{a.applicationId}{a.membershipNo && <span className="block text-mid">{a.membershipNo}</span>}</td>
                    <td className="px-4 py-3 text-xs">{a.city}, {a.district}<span className="block text-[var(--a-muted)]">{a.province}</span></td>
                    <td className="px-4 py-3 text-xs">{a.category}</td>
                    <td className="px-4 py-3 text-xs">{formatDate(a.createdAt, { day: "numeric", month: "short", year: "numeric" })}</td>
                    <td className="px-4 py-3"><StatusBadge status={a.status} /></td>
                    <td className="px-4 py-3">
                      <div className="flex justify-end gap-1.5">
                        <IconBtn label="View details" onClick={() => setViewing(a.id)}><Eye size={14} /></IconBtn>
                        {a.status !== "approved" && <IconBtn label="Approve" onClick={() => setAppStatus(a, "approved")}><CircleCheck size={14} className="text-[#1e8449]" /></IconBtn>}
                        {a.status !== "rejected" && <IconBtn label="Reject" onClick={() => { setRejecting(a); setNote(a.notes); }}><CircleX size={14} className="text-[#c0392b]" /></IconBtn>}
                        <IconBtn label="Delete" danger onClick={() => void remove(a)}><Trash2 size={14} /></IconBtn>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="p-6"><EmptyState title={apps.length ? "No applications match" : "No applications yet"} text={apps.length ? "Try different filters." : "Applications submitted at /membership appear here instantly."} /></div>
        )}
        <div className="px-3 pb-4"><Pagination page={page} pages={pages} onChange={setPage} /></div>
      </div>
      <div className="mt-4"><Notice>Personal details are stored encrypted. Only a masked CNIC is kept; the server blocks a second application with the same CNIC.</Notice></div>

      <Modal open={!!current} onClose={() => setViewing(null)} size="lg" title="Application details">
        {current && (
          <div className="admin">
            <div className="grid gap-6 p-6 md:grid-cols-[170px_1fr]">
              <div>
                <Portrait src={current.photo} name={current.fullName} className="aspect-[3/4] w-full rounded border-2 border-gold" />
                <div className="mt-3 text-center"><StatusBadge status={current.status} /></div>
              </div>
              <div>
                <h3 className="font-display text-2xl text-deep">{current.fullName}</h3>
                <p className="font-mono text-sm text-ink-soft">{current.applicationId}{current.membershipNo ? ` · ${current.membershipNo}` : ""}</p>
                <dl className="mt-4 grid gap-x-6 gap-y-3 text-sm sm:grid-cols-2">
                  {([
                    ["Father / Guardian", current.guardianName], ["Date of birth", formatDate(current.dob)], ["Gender", current.gender], ["CNIC", current.cnicMasked],
                    ["Phone", current.phone], ["Email", current.email || "—"], ["Province", current.province], ["District", current.district],
                    ["City", current.city], ["Category", current.category], ["Education", current.education], ["Occupation", current.occupation],
                    ["Submitted", formatDate(current.createdAt)], ["Reviewed", current.reviewedAt ? formatDate(current.reviewedAt) : "—"],
                  ] as const).map(([k, v]) => (
                    <div key={k}><dt className="text-[0.7rem] uppercase tracking-wider text-ink-soft">{k}</dt><dd className="font-medium text-ink">{v}</dd></div>
                  ))}
                  <div className="sm:col-span-2"><dt className="text-[0.7rem] uppercase tracking-wider text-ink-soft">Address</dt><dd className="font-medium text-ink">{current.address}</dd></div>
                  {current.notes && <div className="sm:col-span-2"><dt className="text-[0.7rem] uppercase tracking-wider text-ink-soft">Admin notes</dt><dd className="text-ink">{current.notes}</dd></div>}
                </dl>
              </div>
            </div>
            <div className="flex flex-wrap items-center justify-end gap-2 border-t border-line bg-cream px-6 py-3">
              <Button variant="ghost" size="sm" className="mr-auto !text-[#9b2c2c]" icon={<Trash2 size={14} />} onClick={() => void remove(current)}>Delete</Button>
              <label className="flex items-center gap-2 text-xs text-ink-soft">Status
                <select className="input !h-9 !w-auto !py-0" value={current.status} onChange={(e) => {
                  const s = e.target.value as ApplicationStatus;
                  if (s === "rejected") { setRejecting(current); setNote(current.notes); } else setAppStatus(current, s);
                }}>
                  <option value="pending">Pending</option><option value="approved">Approved</option><option value="rejected">Rejected</option>
                </select>
              </label>
              {current.status !== "rejected" && <Button variant="outline" icon={<CircleX size={15} />} onClick={() => { setRejecting(current); setNote(current.notes); }}>Reject</Button>}
              {current.status !== "approved" && <Button icon={<CircleCheck size={15} />} onClick={() => setAppStatus(current, "approved")}>Approve</Button>}
            </div>
          </div>
        )}
      </Modal>

      <Modal open={!!rejecting} onClose={() => setRejecting(null)} size="sm" title="Reject application">
        {rejecting && (
          <div className="admin p-6">
            <p className="text-sm text-ink-mid">Rejecting <strong>{rejecting.fullName}</strong>. The note is shown to the applicant when they track their application.</p>
            <TextArea className="mt-4" label="Reason (optional)" rows={3} value={note} onChange={(e) => setNote(e.target.value)} maxLength={400} />
            <div className="mt-5 flex justify-end gap-2">
              <Button variant="outline" onClick={() => setRejecting(null)}>Cancel</Button>
              <Button variant="danger" onClick={() => { setAppStatus(rejecting, "rejected", note.trim()); setRejecting(null); }}>Reject application</Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}

/* ═══ MESSAGES ══════════════════════════════════════════════════ */
export function MessagesAdmin() {
  const msgs = useCollection("messages");
  const toast = useToast();
  const confirm = useConfirm();
  const [sel, setSel] = useState<string | null>(null);
  const [filter, setFilter] = useState<"all" | "unread">("all");
  const list = msgs.filter((m) => filter === "all" || !m.read).slice().sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const current = msgs.find((m) => m.id === sel) ?? null;

  function open(m: ContactMessage) {
    setSel(m.id);
    if (!m.read) repos.messages.update(m.id, { read: true }, { log: false });
  }
  async function remove(m: ContactMessage) {
    if (!(await confirm({ title: "Delete this message?", confirmLabel: "Delete", danger: true }))) return;
    repos.messages.remove(m.id);
    setSel(null);
    toast("Message deleted");
  }

  return (
    <div>
      <PageHeader title="Messages" text="Messages sent through the public Contact page." />
      <div className="grid gap-6 lg:grid-cols-[380px_1fr]">
        <Card title={<span className="flex gap-2">{(["all", "unread"] as const).map((f) => <button key={f} onClick={() => setFilter(f)} className={cn("rounded-full px-3 py-0.5 text-xs font-semibold capitalize", filter === f ? "bg-deep text-gold-light" : "border border-[var(--a-border)]")}>{f}</button>)}</span>} bodyClass="p-0">
          {list.length ? (
            <ul className="thin-scroll max-h-[65vh] divide-y divide-[var(--a-border)] overflow-y-auto">
              {list.map((m) => (
                <li key={m.id}>
                  <button onClick={() => open(m)} className={cn("flex w-full gap-3 px-4 py-3 text-left hover:bg-[var(--a-hover)]", sel === m.id && "bg-[var(--a-hover)]")}>
                    {m.read ? <MailOpen size={16} className="mt-0.5 shrink-0 text-[var(--a-muted)]" /> : <Mail size={16} className="mt-0.5 shrink-0 text-gold" />}
                    <span className="min-w-0">
                      <span className={cn("block truncate text-sm", !m.read && "font-bold")}>{m.subject}</span>
                      <span className="block truncate text-xs text-[var(--a-muted)]">{m.name} · {formatDate(m.createdAt, { day: "numeric", month: "short" })}</span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <div className="p-5"><EmptyState title="Inbox is empty" text="Messages from the Contact page will appear here." /></div>
          )}
        </Card>
        <Card title={current ? current.subject : "Select a message"} actions={current && (
          <div className="flex gap-1.5">
            <IconBtn label="Mark as unread" onClick={() => { repos.messages.update(current.id, { read: false }, { log: false }); setSel(null); }}><Mail size={14} /></IconBtn>
            <IconBtn label="Delete" danger onClick={() => void remove(current)}><Trash2 size={14} /></IconBtn>
          </div>
        )}>
          {current ? (
            <div>
              <div className="flex flex-wrap gap-x-6 gap-y-1 text-sm">
                <span><strong>{current.name}</strong></span>
                <a href={`mailto:${current.email}`} className="text-mid hover:underline">{current.email}</a>
                {current.phone && <span className="flex items-center gap-1"><Phone size={13} /> {current.phone}</span>}
                <span className="text-[var(--a-muted)]">{formatDate(current.createdAt)}</span>
              </div>
              <p className="mt-5 whitespace-pre-line leading-relaxed">{current.message}</p>
              <a href={`mailto:${current.email}?subject=${encodeURIComponent("Re: " + current.subject)}`} className="mt-6 inline-flex"><Button icon={<Reply size={15} />}>Reply by email</Button></a>
            </div>
          ) : (
            <EmptyState title="No message selected" text="Choose a message from the list to read it." />
          )}
        </Card>
      </div>
    </div>
  );
}
