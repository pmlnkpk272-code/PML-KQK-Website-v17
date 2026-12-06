"use client";

import { t } from "@/lib/i18n";
import type { Leader } from "@/lib/data/types";
import { Modal } from "@/components/ui/feedback";
import { Portrait } from "@/components/ui/media";
import { PLATFORM_META } from "@/components/icons/brand";
import { isSafeUrl } from "@/lib/utils";

export function LeaderModal({ leader, onClose }: { leader: Leader | null; onClose: () => void }) {
  return (
    <Modal open={!!leader} onClose={onClose} title={leader?.designation ?? ""} size="lg">
      {leader && (
        <div className="grid md:grid-cols-[300px_1fr]">
          <Portrait src={leader.photo} name={leader.name} className="aspect-[3/4] w-full md:h-full" />
          <div className="p-7">
            <p className="eyebrow">{leader.designation}{leader.region ? ` · ${leader.region}` : ""}</p>
            <h3 className="mt-2 font-display text-3xl font-bold text-deep">{leader.name}</h3>
            {leader.message && <blockquote className="mt-5 border-l-[3px] border-gold pl-4 font-serif text-xl italic text-mid">“{leader.message}”</blockquote>}
            <div className="mt-5 space-y-3 font-serif text-lg leading-relaxed text-ink-mid">
              {leader.bio.split(/\n+/).map((p, i) => <p key={i}>{p}</p>)}
            </div>
            <div className="mt-6 flex gap-2">
              {(["facebook", "x", "youtube"] as const).filter((k) => isSafeUrl(leader.socials?.[k])).map((k) => {
                const { Icon, label } = PLATFORM_META[k];
                return (
                  <a key={k} href={leader.socials[k]} target="_blank" rel="noopener noreferrer" aria-label={t(label)} className="grid h-10 w-10 place-items-center rounded-full border border-line text-deep hover:border-gold hover:bg-gold">
                    <Icon size={16} />
                  </a>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </Modal>
  );
}
