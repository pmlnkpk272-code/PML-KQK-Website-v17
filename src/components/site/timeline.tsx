"use client";

import { t } from "@/lib/i18n";
import { useLayoutEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import type { HistoryEvent } from "@/lib/data/types";
import { HISTORY_CATEGORIES } from "@/lib/data/types";
import { MediaImg } from "@/components/ui/media";
import { usePrefersReducedMotion } from "@/lib/data/hooks";
import { cn, formatDate } from "@/lib/utils";

const catLabel = (c: string) => t(HISTORY_CATEGORIES.find((x) => x.value === c)?.label ?? c);

/** Vertical animated timeline. GSAP ScrollTrigger draws the spine and reveals each milestone. */
export function Timeline({ events }: { events: HistoryEvent[] }) {
  const root = useRef<HTMLDivElement>(null);
  const reduce = usePrefersReducedMotion();

  useLayoutEffect(() => {
    if (reduce || !root.current) return;
    gsap.registerPlugin(ScrollTrigger);
    const ctx = gsap.context(() => {
      gsap.fromTo(
        ".tl-spine-fill",
        { scaleY: 0 },
        { scaleY: 1, ease: "none", scrollTrigger: { trigger: root.current, start: "top 70%", end: "bottom 70%", scrub: 0.6 } },
      );
      gsap.utils.toArray<HTMLElement>(".tl-item").forEach((el) => {
        const fromLeft = el.dataset.side === "left";
        gsap.fromTo(
          el.querySelector(".tl-card"),
          { opacity: 0, x: fromLeft ? -50 : 50 },
          { opacity: 1, x: 0, duration: 0.9, ease: "power3.out", scrollTrigger: { trigger: el, start: "top 82%" } },
        );
        gsap.fromTo(el.querySelector(".tl-dot"), { scale: 0 }, { scale: 1, duration: 0.5, ease: "back.out(2.5)", scrollTrigger: { trigger: el, start: "top 75%" } });
      });
    }, root);
    return () => ctx.revert();
  }, [events, reduce]);

  return (
    <div ref={root} className="relative">
      <div className="absolute bottom-0 left-5 top-0 w-px bg-line md:left-1/2 md:-translate-x-1/2" aria-hidden>
        <div className="tl-spine-fill h-full w-full origin-top bg-gradient-to-b from-gold via-gold to-mid" />
      </div>
      <ol className="space-y-14 md:space-y-20">
        {events.map((e, i) => {
          const side = i % 2 === 0 ? "left" : "right";
          return (
            <li key={e.id} className="tl-item relative grid items-center gap-6 pl-14 md:grid-cols-2 md:gap-16 md:pl-0" data-side={side}>
              <span className="tl-dot absolute left-5 top-8 z-10 grid h-5 w-5 -translate-x-1/2 place-items-center rounded-full border-2 border-gold bg-cream md:left-1/2 md:top-1/2 md:-translate-y-1/2" aria-hidden>
                <span className="h-2 w-2 rotate-45 bg-deep" />
              </span>
              <div className={cn("tl-card", side === "right" && "md:col-start-2")}>
                <article className="overflow-hidden rounded-md border border-line/70 bg-white shadow-[var(--shadow-brand)]">
                  {e.image && (
                    <div className="aspect-[16/8] overflow-hidden">
                      <MediaImg src={e.image} alt={e.title} className="h-full w-full object-cover transition-transform duration-[1.2s] hover:scale-105" />
                    </div>
                  )}
                  <div className="p-6 md:p-7">
                    <div className="flex flex-wrap items-center gap-3">
                      <span className="font-display text-2xl font-bold text-gold">{formatDate(e.date)}</span>
                      <span className="rounded-full bg-gold-pale px-2.5 py-0.5 font-sans text-[0.62rem] font-bold uppercase tracking-[0.16em] text-deep">{catLabel(e.category)}</span>
                    </div>
                    <h3 className="mt-2 font-display text-2xl font-bold text-deep">{e.title}</h3>
                    <p className="mt-2 font-serif text-[1.08rem] leading-relaxed text-ink-mid">{e.description}</p>
                  </div>
                </article>
              </div>
              <div className={cn("hidden md:block", side === "right" ? "md:col-start-1 md:row-start-1 md:text-right" : "")}>
                <span className="font-display text-[5.5rem] font-black leading-none text-deep/[0.06]">{String(i + 1).padStart(2, "0")}</span>
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
