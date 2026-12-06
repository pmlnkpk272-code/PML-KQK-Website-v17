"use client";

import { useEffect } from "react";
import { useSettings } from "@/lib/data/hooks";
import { resolveMediaUrl } from "@/lib/storage/media";

const HEX = /^#[0-9a-f]{6}$/i;

/** Pushes admin-controlled brand settings (colors, favicon) into the live document. */
export function ThemeApplier() {
  const s = useSettings();
  useEffect(() => {
    const root = document.documentElement;
    if (HEX.test(s.colors.primary)) root.style.setProperty("--brand-primary", s.colors.primary);
    if (HEX.test(s.colors.secondary)) root.style.setProperty("--brand-secondary", s.colors.secondary);
  }, [s.colors.primary, s.colors.secondary]);

  useEffect(() => {
    let alive = true;
    if (!s.favicon) return;
    resolveMediaUrl(s.favicon).then((url) => {
      if (!alive || !url) return;
      let link = document.querySelector<HTMLLinkElement>("link[rel='icon'][data-dynamic]");
      if (!link) {
        link = document.createElement("link");
        link.rel = "icon";
        link.dataset.dynamic = "true";
        document.head.appendChild(link);
      }
      link.href = url;
    });
    return () => {
      alive = false;
    };
  }, [s.favicon]);
  return null;
}
