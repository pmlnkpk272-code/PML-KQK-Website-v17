"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { t } from "@/lib/i18n";
import { usePagesL } from "@/lib/data/hooks";
import { Portrait } from "@/components/ui/media";
import { Reveal, Stagger, StaggerItem } from "@/components/ui/motion";
import { DynamicIcon } from "@/components/icons/dynamic";
import { cn } from "@/lib/utils";

/**
 * "PML Qayyum — Major Key Role for Pakistan": Khan-e-Azam Khan Abdul Qayyum Khan's milestones
 * under the leadership of Quaid-e-Azam. Pinned near the top of the home page and shown on History.
 * Edited in Admin → About, Heritage & Constitution.
 */
export function KeyRoleSection({ compactHeader = false }: { compactHeader?: boolean }) {
  const { keyRole, heritage } = usePagesL();
  if (!keyRole?.items?.length) return null;
  const quaid = heritage?.find((h) => /Jinnah|جناح/.test(h.name));
  const qayyum = heritage?.find((h) => /Qayyum Khan|عبدالقیوم/.test(h.name));

  return (
    <section id="key-role" className="relative scroll-mt-24 overflow-hidden bg-deep py-20 text-white md:py-24">
      <div className="absolute inset-0 bg-geometric-dark opacity-50" aria-hidden />
      <div className="absolute -left-40 top-0 h-[520px] w-[520px] rounded-full bg-gold/10 blur-3xl" aria-hidden />
      <div className="relative mx-auto grid max-w-7xl gap-12 px-6 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.6fr)] lg:gap-14">
        {/* heading + portraits */}
        <div className="lg:sticky lg:top-28 lg:self-start">
          <Reveal>
            <p className="eyebrow flex items-center gap-3"><span className="h-px w-10 bg-gold" /> {keyRole.eyebrow}</p>
            <h2 className={cn("mt-3 font-display font-bold leading-tight", compactHeader ? "text-4xl" : "text-4xl md:text-5xl")}>{keyRole.title}</h2>
            <p className="mt-4 font-serif text-xl leading-relaxed text-gold-pale/85">{keyRole.subtitle}</p>
          </Reveal>
          {(quaid || qayyum) && (
            <Reveal delay={0.1}>
              <div className="mt-8 flex items-end gap-4">
                {[quaid, qayyum].filter(Boolean).map((h, i) => (
                  <figure key={h!.name} className={cn("overflow-hidden rounded-md border border-gold/40 bg-white/5 shadow-[0_20px_50px_-20px_rgba(0,0,0,.7)]", i === 0 ? "w-[42%]" : "w-[50%]")}>
                    <Portrait src={h!.photo} name={h!.name} className="aspect-[4/5] w-full !object-top" monogramClass="!text-3xl" />
                    <figcaption className="px-3 py-2 font-sans text-[0.7rem] font-semibold leading-snug text-gold-light">{h!.name}</figcaption>
                  </figure>
                ))}
              </div>
            </Reveal>
          )}
          <Reveal delay={0.15}>
            <Link href="/history#heritage" className="mt-7 inline-flex items-center gap-2 font-sans text-xs font-semibold uppercase tracking-[0.16em] text-gold hover:text-gold-light">
              {t("Read the full biography")} <ArrowRight size={14} className="rtl:rotate-180" />
            </Link>
          </Reveal>
        </div>

        {/* milestones */}
        <Stagger className="relative space-y-4 before:absolute before:bottom-6 before:start-6 before:top-6 before:w-px before:bg-gradient-to-b before:from-gold/70 before:via-gold/30 before:to-transparent">
          {keyRole.items.map((it, i) => (
            <StaggerItem key={i}>
              <article className="group relative rounded-md border border-white/10 bg-white/[0.05] p-5 backdrop-blur-sm transition hover:border-gold/50 hover:bg-white/[0.08] md:p-6">
                <div className="flex items-start gap-4">
                  <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-gold text-deep shadow-lg transition-transform group-hover:scale-105"><DynamicIcon name={it.icon} size={21} /></span>
                  <div className="min-w-0">
                    <p className="font-sans text-[0.7rem] font-bold uppercase tracking-[0.16em] text-gold-light">
                      <span className="me-2 inline-block rounded-full bg-gold/15 px-2 py-0.5 text-gold" dir="auto">{it.year}</span>
                      {String(i + 1).padStart(2, "0")}
                    </p>
                    <h3 className="mt-2 font-display text-2xl leading-snug">{it.label}</h3>
                    <p className="mt-2 font-serif text-[1.08rem] leading-relaxed text-gold-pale/85">{it.text}</p>
                  </div>
                </div>
              </article>
            </StaggerItem>
          ))}
        </Stagger>
      </div>
    </section>
  );
}
