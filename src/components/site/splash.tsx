"use client";

import { useEffect, useState } from "react";

/**
 * Opening screen shown once per browser session (about 4 seconds) on the public site:
 * the party seal, its name, the leadership poster, the slogan and a waving flag.
 * It is rendered on the server so it is the first thing a visitor sees while the page loads.
 * A tiny inline script hides it before the first paint when it has already been seen this session.
 */
const KEY = "pmlkqk:splash-seen";
const SHOW_MS = 3800;
const FADE_MS = 700;

export const SPLASH_BOOT = `try{if(sessionStorage.getItem("${KEY}")){document.documentElement.classList.add("splash-done")}else{document.documentElement.classList.add("splash-on")}}catch(e){document.documentElement.classList.add("splash-done")}`;

function Flag({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 150 100" className={className} aria-hidden>
      <defs>
        <linearGradient id="splash-sheen" x1="0" x2="1" y1="0" y2="0">
          <stop offset="0" stopColor="#fff" stopOpacity="0" />
          <stop offset=".5" stopColor="#fff" stopOpacity=".28" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </linearGradient>
      </defs>
      <rect width="37.5" height="100" fill="#ffffff" />
      <rect x="37.5" width="112.5" height="100" fill="#01411C" />
      <circle cx="96" cy="50" r="26" fill="#ffffff" />
      <circle cx="104" cy="44" r="23" fill="#01411C" />
      <path d="M113 33l2.6 7.9h8.3l-6.7 4.9 2.6 7.9-6.8-4.9-6.7 4.9 2.6-7.9-6.7-4.9h8.3z" fill="#ffffff" transform="rotate(-12 113 43)" />
      <rect className="splash-sheen" width="60" height="100" fill="url(#splash-sheen)" />
    </svg>
  );
}

export function Splash() {
  const [state, setState] = useState<"show" | "fade" | "gone">("show");

  useEffect(() => {
    let seen = false;
    try { seen = !!sessionStorage.getItem(KEY); } catch { seen = true; }
    if (seen) { setState("gone"); return; }
    const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    const t1 = window.setTimeout(() => setState("fade"), reduce ? 1600 : SHOW_MS);
    return () => window.clearTimeout(t1);
  }, []);

  useEffect(() => {
    if (state !== "fade") return;
    try { sessionStorage.setItem(KEY, "1"); } catch { /* ignore */ }
    const t2 = window.setTimeout(() => {
      setState("gone");
      document.documentElement.classList.remove("splash-on");
      document.documentElement.classList.add("splash-done");
    }, FADE_MS);
    return () => window.clearTimeout(t2);
  }, [state]);

  useEffect(() => {
    if (state !== "show") return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape" || e.key === "Enter") setState("fade"); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [state]);

  if (state === "gone") return null;

  return (
    <div
      id="splash"
      role="dialog"
      aria-modal="true"
      aria-label="Pakistan Muslim League (Qayyum) — Awam Ka Pakistan, Hum Sab Ka Pakistan"
      className={`splash fixed inset-0 z-[200] flex flex-col items-center justify-center overflow-hidden bg-[#04140a] px-5 py-8 text-white transition-opacity duration-700 ${state === "fade" ? "pointer-events-none opacity-0" : "opacity-100"}`}
    >
      {/* atmosphere: blurred poster, green wash, crescent watermark */}
      <div className="absolute inset-0 -z-10 scale-110 bg-cover bg-center opacity-35 blur-2xl" style={{ backgroundImage: "url(/brand/leaders-poster.webp)" }} aria-hidden />
      <div className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_center,rgba(10,61,31,.55)_0%,rgba(4,20,10,.95)_70%)]" aria-hidden />
      <svg viewBox="0 0 200 200" className="splash-watermark absolute -right-24 top-1/2 -z-10 h-[130vmin] w-[130vmin] -translate-y-1/2 opacity-[0.06]" aria-hidden>
        <circle cx="90" cy="100" r="80" fill="#fff" />
        <circle cx="110" cy="88" r="72" fill="#04140a" />
        <path d="M150 50l6 18h19l-15 11 6 18-16-11-15 11 6-18-15-11h19z" fill="#fff" />
      </svg>

      <div className="flex w-full max-w-4xl flex-col items-center text-center">
        {/* seal */}
        <div className="splash-in relative" style={{ animationDelay: "0ms" }}>
          <span className="splash-ring absolute -inset-2.5 rounded-full border-2 border-dashed border-[#c8993a]/70" aria-hidden />
          <span className="splash-glow absolute -inset-6 rounded-full bg-[#c8993a]/20 blur-2xl" aria-hidden />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/brand/logo.webp" alt="" width={96} height={96} className="relative h-20 w-20 rounded-full bg-white object-cover shadow-[0_10px_40px_rgba(0,0,0,.5)] ring-2 ring-[#c8993a] sm:h-24 sm:w-24" />
        </div>

        <p lang="ur" dir="rtl" className="splash-in mt-5 font-urdu text-2xl leading-[1.9] text-[#e7cf98] sm:text-3xl" style={{ animationDelay: "250ms" }}>پاکستان مسلم لیگ (قیوم)</p>
        <h1 className="splash-in font-display text-2xl font-bold tracking-wide sm:text-4xl" style={{ animationDelay: "400ms" }}>Pakistan Muslim League <span className="text-[#e7cf98]">(Qayyum)</span></h1>

        {/* the leadership poster */}
        <figure className="splash-rise relative mt-5 w-full overflow-hidden rounded-lg border border-[#c8993a]/50 shadow-[0_30px_90px_-20px_rgba(0,0,0,.8)] sm:mt-6" style={{ animationDelay: "550ms", maxWidth: "min(100%, calc((100svh - 450px) * 1.57))" }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/brand/leaders-poster.webp" alt="Quaid-e-Azam Muhammad Ali Jinnah, Khan Abdul Qayyum Khan, Syed Faqir Hussain Bukhari and President Syed Saqlain Abbas Bukhari" fetchPriority="high" className="aspect-[1600/1018] w-full object-cover" />
          <span className="splash-shine pointer-events-none absolute inset-0" aria-hidden />
        </figure>

        <div className="splash-in mt-6 flex items-center gap-3 sm:mt-7" style={{ animationDelay: "900ms" }}>
          <Flag className="splash-flag h-7 w-auto rounded-[2px] shadow-md sm:h-8" />
          <p className="font-sans text-[0.68rem] font-semibold uppercase tracking-[0.3em] text-[#e7cf98] sm:text-xs">Awam Ka Pakistan · Hum Sab Ka Pakistan</p>
        </div>
        <p lang="ur" dir="rtl" className="splash-in mt-1 font-urdu text-lg leading-[2] text-white/80 sm:text-xl" style={{ animationDelay: "1050ms" }}>اتحاد، ایمان، نظم و ضبط، خدمت</p>

        {/* progress */}
        <div className="splash-in mt-5 h-[3px] w-56 overflow-hidden rounded-full bg-white/15" style={{ animationDelay: "300ms" }} aria-hidden>
          <span className="splash-progress block h-full rounded-full bg-gradient-to-r from-[#c8993a] via-[#e7cf98] to-[#c8993a]" style={{ animationDuration: `${SHOW_MS}ms` }} />
        </div>
      </div>

      <button type="button" onClick={() => setState("fade")} className="absolute bottom-5 right-5 rounded-full border border-white/25 px-4 py-1.5 font-sans text-[0.68rem] font-semibold uppercase tracking-[0.2em] text-white/75 transition hover:border-[#c8993a] hover:text-[#e7cf98]">
        Skip
      </button>
    </div>
  );
}
