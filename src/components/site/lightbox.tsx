"use client";

import { t } from "@/lib/i18n";
import { useEffect } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import type { MediaItem } from "@/lib/data/types";
import { Modal } from "@/components/ui/feedback";
import { MediaImg, VideoPlayer } from "@/components/ui/media";
import { formatDate } from "@/lib/utils";

export function Lightbox({ items, index, onIndex }: { items: MediaItem[]; index: number | null; onIndex: (i: number | null) => void }) {
  const item = index !== null ? items[index] : undefined;
  useEffect(() => {
    if (index === null) return;
    const on = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") onIndex((index + 1) % items.length);
      if (e.key === "ArrowLeft") onIndex((index - 1 + items.length) % items.length);
    };
    window.addEventListener("keydown", on);
    return () => window.removeEventListener("keydown", on);
  }, [index, items.length, onIndex]);

  return (
    <Modal open={!!item} onClose={() => onIndex(null)} title={item?.title ?? ""} size="xl">
      {item && (
        <div>
          <div className="relative bg-black">
            {item.type === "image" ? (
              <MediaImg src={item.src} alt={item.title} className="mx-auto max-h-[70vh] w-auto object-contain" />
            ) : (
              <div className="p-2"><VideoPlayer url={item.videoUrl} poster={item.thumbnail} title={item.title} /></div>
            )}
            {items.length > 1 && (
              <>
                <button aria-label={t("Previous")} onClick={() => onIndex((index! - 1 + items.length) % items.length)} className="absolute left-3 top-1/2 grid h-11 w-11 -translate-y-1/2 place-items-center rounded-full bg-black/50 text-white hover:bg-gold hover:text-deep"><ChevronLeft /></button>
                <button aria-label={t("Next")} onClick={() => onIndex((index! + 1) % items.length)} className="absolute right-3 top-1/2 grid h-11 w-11 -translate-y-1/2 place-items-center rounded-full bg-black/50 text-white hover:bg-gold hover:text-deep"><ChevronRight /></button>
              </>
            )}
          </div>
          <div className="flex flex-wrap items-start justify-between gap-3 p-5">
            <div>
              <p className="eyebrow">{t(item.category)} · {item.album}</p>
              <p className="mt-1 font-serif text-lg text-ink-mid">{item.caption}</p>
            </div>
            <p className="font-sans text-xs text-ink-soft">{formatDate(item.date)} · {index! + 1} / {items.length}</p>
          </div>
        </div>
      )}
    </Modal>
  );
}
