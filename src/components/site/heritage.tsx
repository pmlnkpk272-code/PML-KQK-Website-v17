"use client";

import { useState } from "react";
import { ArrowRight } from "lucide-react";
import { t } from "@/lib/i18n";
import type { HistoricLeader } from "@/lib/data/types";
import { usePagesL } from "@/lib/data/hooks";
import { Portrait } from "@/components/ui/media";
import { Modal } from "@/components/ui/feedback";
import { Stagger, StaggerItem } from "@/components/ui/motion";
import { cn } from "@/lib/utils";

/** "1947 (KP Accession): text" → bold label + text. Lines without a label are shown as plain text. */
function splitDetail(d: string) {
  const i = d.indexOf(": ");
  return i > 0 && i < 60 ? { label: d.slice(0, i), text: d.slice(i + 2) } : { label: "", text: d };
}

function HeritageModal({ h, onClose }: { h: HistoricLeader | null; onClose: () => void }) {
  return (
    <Modal open={!!h} onClose={onClose} title={h?.title ?? ""} size="lg">
      {h && (
        <div className="grid md:grid-cols-[280px_1fr]">
          <div className="relative">
            <Portrait src={h.photo} name={h.name} className="aspect-[4/5] w-full !object-top md:sticky md:top-0" monogramClass="!text-4xl" />
          </div>
          <div className="p-7 md:p-8">
            <p className="eyebrow"><span className="ltr inline-block">{h.years}</span></p>
            <h3 className="mt-1 font-display text-3xl font-bold leading-tight text-deep">{h.name}</h3>
            <p className="mt-1 font-sans text-sm font-semibold text-mid">{h.title}</p>
            {h.tagline && <p className="mt-2 font-serif text-[1.05rem] italic text-gold">{h.tagline}</p>}
            <div className="mt-5 space-y-4">
              {h.text.split(/\n\s*\n/).map((para, i) => <p key={i} className="font-serif text-[1.12rem] leading-relaxed text-ink-mid">{para.trim()}</p>)}
            </div>
            {!!h.details?.length && (
              <ol className="relative mt-6 space-y-4 border-s-2 border-gold/40 ps-5">
                {h.details.map((d, i) => {
                  const { label, text } = splitDetail(d);
                  return (
                    <li key={i} className="relative">
                      <span className="absolute -start-[27px] top-1.5 h-3 w-3 rounded-full border-2 border-gold bg-white" aria-hidden />
                      {label && <p className="font-sans text-[0.78rem] font-bold uppercase tracking-[0.08em] text-gold">{label}</p>}
                      <p className="font-serif text-[1.05rem] leading-relaxed text-ink">{text}</p>
                    </li>
                  );
                })}
              </ol>
            )}
            {h.closing && <p className="mt-6 border-s-4 border-gold bg-gold-pale/40 px-4 py-3 font-serif text-[1.08rem] italic leading-relaxed text-mid">{h.closing}</p>}
          </div>
        </div>
      )}
    </Modal>
  );
}

/** Historic leaders of the Muslim League — managed in Admin → About, Heritage & Constitution. Each card opens the full biography. */
export function HeritageStrip({ compact = false, light = false }: { compact?: boolean; light?: boolean }) {
  const { heritage } = usePagesL();
  const [open, setOpen] = useState<HistoricLeader | null>(null);
  if (!heritage?.length) return null;
  return (
    <>
      <Stagger className={cn("grid gap-5", compact ? "grid-cols-2 lg:grid-cols-4" : "md:grid-cols-2")}>
        {heritage.map((h, i) => (
          <StaggerItem key={h.name + i}>
            <button
              type="button"
              onClick={() => setOpen(h)}
              aria-label={`${t("Read biography")}: ${h.name}`}
              className={cn("group flex h-full w-full overflow-hidden rounded-md border text-start transition-shadow hover:shadow-[var(--shadow-lift)]", light ? "border-gold/25 bg-white/[0.04]" : "border-line/70 bg-white shadow-[var(--shadow-brand)]", compact ? "flex-col" : "flex-col sm:flex-row")}
            >
              <div className={cn("relative shrink-0 overflow-hidden", compact ? "aspect-[4/5]" : "aspect-[4/5] sm:aspect-auto sm:w-48")}>
                <Portrait src={h.photo} name={h.name.replace(/^Quaid-e-Azam\s+/, "")} className="h-full w-full !object-top transition-transform duration-700 group-hover:scale-105" monogramClass={compact ? "!text-2xl" : "!text-3xl"} />
                <span className="absolute left-3 top-3 rounded-full bg-deep/85 px-2.5 py-0.5 font-sans text-[0.62rem] font-bold tracking-wider text-gold-light"><span className="ltr inline-block">{h.years}</span></span>
              </div>
              <div className={cn("flex flex-1 flex-col", compact ? "p-4" : "p-6")}>
                <p className="font-sans text-[0.62rem] font-bold uppercase tracking-[0.16em] text-gold">{h.title}</p>
                <h3 className={cn("mt-1 font-display font-bold leading-tight", light ? "text-white" : "text-deep", compact ? "text-lg" : "text-2xl")}>{h.name}</h3>
                <p className={cn("mt-2 flex-1 font-serif leading-relaxed", light ? "text-gold-pale/85" : "text-ink-mid", compact ? "line-clamp-3 text-[0.98rem]" : "line-clamp-5 text-[1.08rem]")}>{h.text.split(/\n\s*\n/)[0]}</p>
                <span className={cn("mt-3 inline-flex items-center gap-1.5 font-sans text-[0.68rem] font-semibold uppercase tracking-[0.14em]", light ? "text-gold-light" : "text-gold")}>
                  {t("Read biography")} <ArrowRight size={12} className="transition-transform group-hover:translate-x-0.5 rtl:rotate-180" />
                </span>
              </div>
            </button>
          </StaggerItem>
        ))}
      </Stagger>
      <HeritageModal h={open} onClose={() => setOpen(null)} />
    </>
  );
}
