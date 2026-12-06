"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "framer-motion";
import { CircleCheck, CircleAlert, Info, X, TriangleAlert } from "lucide-react";
import { Button } from "./primitives";
import { cn } from "@/lib/utils";
import { t } from "@/lib/i18n";

/* ── Modal / Drawer ─────────────────────────────────────────────── */
export function Modal({
  open, onClose, title, children, footer, size = "md", side = false, labelledBy,
}: {
  open: boolean;
  onClose: () => void;
  title?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
  size?: "sm" | "md" | "lg" | "xl" | "full";
  side?: boolean;
  labelledBy?: string;
}) {
  const panel = useRef<HTMLDivElement>(null);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  useEffect(() => {
    if (!open) return;
    const prev = document.activeElement as HTMLElement | null;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeRef.current();
      if (e.key === "Tab" && panel.current) {
        const f = panel.current.querySelectorAll<HTMLElement>('a[href],button:not([disabled]),input,select,textarea,[tabindex]:not([tabindex="-1"])');
        if (!f.length) return;
        const first = f[0], last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    };
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    // Move focus into the dialog once — but never steal it from a field the user is already in.
    const t = setTimeout(() => {
      if (panel.current && !panel.current.contains(document.activeElement)) panel.current.focus();
    }, 30);
    return () => {
      clearTimeout(t);
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
      prev?.focus?.();
    };
  }, [open]); // focus is moved only when the dialog opens, never while typing

  const widths = { sm: "max-w-md", md: "max-w-2xl", lg: "max-w-4xl", xl: "max-w-6xl", full: "max-w-[1400px]" };
  if (!mounted) return null;
  return createPortal(
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[100] flex items-end justify-center sm:items-center" role="presentation">
          <motion.div className="absolute inset-0 bg-[#06180d]/65 backdrop-blur-[2px]" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} />
          <motion.div
            ref={panel}
            tabIndex={-1}
            role="dialog"
            aria-modal="true"
            aria-labelledby={labelledBy}
            initial={side ? { x: "100%" } : { opacity: 0, y: 24, scale: 0.98 }}
            animate={side ? { x: 0 } : { opacity: 1, y: 0, scale: 1 }}
            exit={side ? { x: "100%" } : { opacity: 0, y: 16 }}
            transition={{ type: "spring", damping: 30, stiffness: 320 }}
            className={cn(
              "relative z-10 flex w-full flex-col overflow-hidden bg-white shadow-2xl outline-none",
              side ? "ml-auto h-full sm:h-full" : "max-h-[92vh] rounded-t-xl sm:mx-4 sm:rounded-lg",
              widths[size],
            )}
          >
            {title !== undefined && (
              <div className="flex items-center justify-between gap-4 border-b-2 border-gold bg-deep px-5 py-3.5">
                <h2 id={labelledBy} className="font-display text-lg text-white">{title}</h2>
                <button onClick={onClose} aria-label={t("Close")} className="grid h-8 w-8 place-items-center rounded text-gold-light hover:bg-white/10">
                  <X size={18} />
                </button>
              </div>
            )}
            <div className="thin-scroll flex-1 overflow-y-auto">{children}</div>
            {footer && <div className="flex flex-wrap items-center justify-end gap-2 border-t border-line/70 bg-cream px-5 py-3">{footer}</div>}
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body,
  );
}

/* ── Toasts ─────────────────────────────────────────────────────── */
type ToastKind = "success" | "error" | "info";
interface Toast { id: number; kind: ToastKind; text: string }
const ToastCtx = createContext<(text: string, kind?: ToastKind) => void>(() => {});
export const useToast = () => useContext(ToastCtx);

/* ── Confirm dialog ─────────────────────────────────────────────── */
interface ConfirmOpts { title: string; text?: string; confirmLabel?: string; danger?: boolean }
const ConfirmCtx = createContext<(o: ConfirmOpts) => Promise<boolean>>(async () => false);
export const useConfirm = () => useContext(ConfirmCtx);

export function FeedbackProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const push = useCallback((text: string, kind: ToastKind = "success") => {
    const id = Date.now() + Math.random();
    setToasts((t) => [...t, { id, kind, text }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 4200);
  }, []);

  const [confirmState, setConfirmState] = useState<(ConfirmOpts & { resolve: (v: boolean) => void }) | null>(null);
  const confirm = useCallback((o: ConfirmOpts) => new Promise<boolean>((resolve) => setConfirmState({ ...o, resolve })), []);
  const close = (v: boolean) => {
    confirmState?.resolve(v);
    setConfirmState(null);
  };

  const icons = { success: CircleCheck, error: CircleAlert, info: Info };
  return (
    <ToastCtx.Provider value={push}>
      <ConfirmCtx.Provider value={confirm}>
        {children}
        <div aria-live="polite" className="pointer-events-none fixed right-4 top-4 z-[200] flex w-[min(380px,calc(100vw-2rem))] flex-col gap-2">
          <AnimatePresence>
            {toasts.map((t) => {
              const I = icons[t.kind];
              return (
                <motion.div
                  key={t.id}
                  initial={{ opacity: 0, x: 60 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 60 }}
                  className={cn(
                    "pointer-events-auto flex items-start gap-3 rounded-[var(--radius)] border-l-4 px-4 py-3 font-sans text-sm text-white shadow-xl",
                    t.kind === "error" ? "border-[#ff6b6b] bg-[#7b1c1c]" : t.kind === "info" ? "border-gold-light bg-[#1f2a24]" : "border-gold bg-deep",
                  )}
                >
                  <I size={18} className="mt-px shrink-0" aria-hidden />
                  <span className="leading-snug">{t.text}</span>
                </motion.div>
              );
            })}
          </AnimatePresence>
        </div>
        <Modal open={!!confirmState} onClose={() => close(false)} size="sm" labelledBy="confirm-title">
          {confirmState && (
            <div className="p-6">
              <div className="flex gap-4">
                <div className={cn("grid h-11 w-11 shrink-0 place-items-center rounded-full", confirmState.danger ? "bg-[#fdf2f2] text-[#9b2c2c]" : "bg-gold-pale text-deep")}>
                  <TriangleAlert size={20} />
                </div>
                <div>
                  <h2 id="confirm-title" className="font-display text-lg text-deep">{confirmState.title}</h2>
                  {confirmState.text && <p className="mt-1 font-sans text-sm text-ink-mid">{confirmState.text}</p>}
                </div>
              </div>
              <div className="mt-6 flex justify-end gap-2">
                <Button variant="outline" onClick={() => close(false)}>{t("Cancel")}</Button>
                <Button variant={confirmState.danger ? "danger" : "primary"} onClick={() => close(true)} autoFocus>
                  {confirmState.confirmLabel ?? "Confirm"}
                </Button>
              </div>
            </div>
          )}
        </Modal>
      </ConfirmCtx.Provider>
    </ToastCtx.Provider>
  );
}
