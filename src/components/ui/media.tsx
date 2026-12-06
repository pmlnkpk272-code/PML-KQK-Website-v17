"use client";

import { useRef, useState, type ImgHTMLAttributes } from "react";
import { ImagePlus, Link2, Trash2, UploadCloud, Film, LoaderCircle } from "lucide-react";
import { useMediaUrl } from "@/lib/data/hooks";
import { storeUpload } from "@/lib/storage/media";
import { cn, initials, isSafeUrl, youtubeId } from "@/lib/utils";
import { t } from "@/lib/i18n";

/** Image that understands MediaRefs (URLs, data URLs, IndexedDB blobs). Lazy-loaded. */
export function MediaImg({ src, alt, className, fallback, ...rest }: Omit<ImgHTMLAttributes<HTMLImageElement>, "src"> & { src?: string; fallback?: React.ReactNode }) {
  const url = useMediaUrl(src);
  const [failed, setFailed] = useState(false);
  if (!url || failed)
    return (
      <>{fallback ?? <div className={cn("bg-[linear-gradient(135deg,var(--green-deep),var(--green-mid))]", className)} aria-label={alt} role="img" />}</>
    );
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={url} alt={alt} loading="lazy" decoding="async" className={className} onError={() => setFailed(true)} {...rest} />;
}

/** Leader portrait with an elegant monogram when no photograph is uploaded. */
export function Portrait({ src, name, className, monogramClass }: { src?: string; name: string; className?: string; monogramClass?: string }) {
  return (
    <MediaImg
      src={src}
      alt={`Portrait of ${name}`}
      className={cn("object-cover object-[center_18%]", className)}
      fallback={
        <div role="img" aria-label={`Portrait placeholder for ${name}`} className={cn("relative grid place-items-center overflow-hidden bg-geometric-dark", className)}>
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_35%,rgba(200,153,58,.28),transparent_60%)]" />
          <span className={cn("relative grid aspect-square w-[42%] max-w-[9rem] place-items-center rounded-full border border-gold/40 font-display text-4xl font-bold text-gold-light shadow-[inset_0_0_30px_rgba(200,153,58,.15)]", monogramClass)}>{initials(name)}</span>
        </div>
      }
    />
  );
}

/** Video player for YouTube links or uploaded video blobs. */
export function VideoPlayer({ url, poster, title }: { url?: string; poster?: string; title: string }) {
  const id = youtubeId(url);
  const blobUrl = useMediaUrl(url?.startsWith("media:") ? url : undefined);
  const posterUrl = useMediaUrl(poster);
  if (id)
    return (
      <iframe
        className="aspect-video w-full rounded"
        src={`https://www.youtube-nocookie.com/embed/${id}?rel=0`}
        title={title}
        allow="accelerometer; encrypted-media; gyroscope; picture-in-picture"
        allowFullScreen
        loading="lazy"
      />
    );
  if (blobUrl) return <video className="aspect-video w-full rounded bg-black" src={blobUrl} poster={posterUrl} controls preload="metadata" />;
  if (url && isSafeUrl(url) && /\.(mp4|webm)(\?|$)/i.test(url)) return <video className="aspect-video w-full rounded bg-black" src={url} poster={posterUrl} controls preload="metadata" />;
  return (
    <div className="relative aspect-video w-full overflow-hidden rounded bg-deep">
      <MediaImg src={poster} alt={title} className="h-full w-full object-cover opacity-50" />
      <div className="absolute inset-0 grid place-items-center p-6 text-center">
        <div>
          <Film className="mx-auto mb-2 text-gold-light" />
          <p className="font-sans text-sm text-white">{t("Video not linked yet")}</p>
          <p className="font-sans text-xs text-white/70">
            {url && isSafeUrl(url) ? (
              <a className="underline" href={url} target="_blank" rel="noopener noreferrer">{t("Open video link")}</a>
            ) : (
              t("Add a YouTube link or upload a video from the admin dashboard.")
            )}
          </p>
        </div>
      </div>
    </div>
  );
}

/** Upload (to IndexedDB) or paste a URL. Shows a live preview. */
export function MediaInput({
  label, value, onChange, kind = "image", error, aspect = "aspect-video", hint,
}: {
  label: string;
  value?: string;
  onChange: (v: string) => void;
  kind?: "image" | "video" | "file";
  error?: string;
  aspect?: string;
  hint?: string;
}) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [localErr, setLocalErr] = useState<string>();
  const [urlMode, setUrlMode] = useState(false);
  const [draftUrl, setDraftUrl] = useState("");

  async function onFile(f?: File) {
    if (!f) return;
    setBusy(true);
    setLocalErr(undefined);
    try {
      onChange(await storeUpload(f, kind));
    } catch (e) {
      setLocalErr(e instanceof Error ? e.message : "Upload failed");
    } finally {
      setBusy(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  }

  const err = localErr || error;
  const isVideoValue = kind !== "image";
  return (
    <div className="flex flex-col gap-1.5">
      <span className="label">{label}</span>
      <div
        className={cn("group relative overflow-hidden rounded-[var(--radius)] border-2 border-dashed bg-cream transition-colors", err ? "border-danger" : "border-line hover:border-mid", aspect)}
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          void onFile(e.dataTransfer.files?.[0]);
        }}
      >
        {value && !isVideoValue ? (
          <MediaImg src={value} alt={`${label} preview`} className="h-full w-full object-cover" />
        ) : value && isVideoValue ? (
          <div className="grid h-full place-items-center bg-deep p-3 text-center font-sans text-xs text-gold-pale">
            <div><Film className="mx-auto mb-1" />{value.startsWith("media:") ? `Uploaded ${kind === "file" ? "PDF" : "video"} attached` : <span className="break-all">{value}</span>}</div>
          </div>
        ) : (
          <button type="button" onClick={() => fileRef.current?.click()} className="flex h-full w-full flex-col items-center justify-center gap-1 p-4 text-ink-soft">
            {busy ? <LoaderCircle className="animate-spin text-mid" /> : kind === "image" ? <ImagePlus /> : <UploadCloud />}
            <span className="font-sans text-xs">Click or drop to upload {kind === "file" ? "PDF" : kind}</span>
          </button>
        )}
        {busy && <div className="absolute inset-0 grid place-items-center bg-white/70"><LoaderCircle className="animate-spin text-mid" /></div>}
      </div>
      <div className="flex flex-wrap gap-1.5 font-sans text-xs">
        <button type="button" onClick={() => fileRef.current?.click()} className="inline-flex items-center gap-1 rounded border border-line bg-white px-2 py-1 hover:border-mid">
          <UploadCloud size={13} /> Upload
        </button>
        <button type="button" onClick={() => setUrlMode((v) => !v)} className="inline-flex items-center gap-1 rounded border border-line bg-white px-2 py-1 hover:border-mid">
          <Link2 size={13} /> {kind === "video" ? "Video URL" : kind === "file" ? "File URL" : "Image URL"}
        </button>
        {value && (
          <button type="button" onClick={() => onChange("")} className="inline-flex items-center gap-1 rounded border border-line bg-white px-2 py-1 text-[#9b2c2c] hover:border-[#9b2c2c]">
            <Trash2 size={13} /> Remove
          </button>
        )}
      </div>
      {urlMode && (
        <div className="flex gap-1.5">
          <input className="input !py-1.5 !text-xs" placeholder="https://…" value={draftUrl} onChange={(e) => setDraftUrl(e.target.value)} aria-label={`${label} URL`} />
          <button
            type="button"
            className="rounded bg-deep px-3 font-sans text-xs text-white"
            onClick={() => {
              if (!isSafeUrl(draftUrl)) return setLocalErr("Enter a valid https:// URL");
              setLocalErr(undefined);
              onChange(draftUrl.trim());
              setDraftUrl("");
              setUrlMode(false);
            }}
          >
            Use
          </button>
        </div>
      )}
      <input ref={fileRef} type="file" hidden accept={kind === "image" ? "image/jpeg,image/png,image/webp,image/gif" : kind === "video" ? "video/mp4,video/webm" : "application/pdf"} onChange={(e) => void onFile(e.target.files?.[0])} />
      {err ? <p role="alert" className="font-sans text-[0.75rem] text-danger">{err}</p> : hint ? <p className="font-sans text-[0.72rem] text-ink-soft">{hint}</p> : null}
    </div>
  );
}
