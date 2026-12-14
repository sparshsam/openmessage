import { FileText, Pause, Play } from "lucide-react";
import { useEffect, useState } from "react";
import { buttonStyles } from "../../components/Button";
import { useApp } from "../../core/settings/AppProvider";
import { formatDuration } from "../../core/utils/format";
import type { Message } from "../../core/messaging/types";

export function MediaPreview({ message }: { message: Message }) {
  const media = message.media;
  const { adapter, settings } = useApp();
  const [playing, setPlaying] = useState(false);
  const [url, setUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (
      media?.loadable &&
      !media.simulated &&
      settings.autoDownloadMedia === "always" &&
      !url &&
      !loading
    ) {
      void load();
    }
    // load is intentionally not a dependency; this runs when the policy changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [settings.autoDownloadMedia]);

  if (!media) return null;

  async function load() {
    if (!adapter.loadMedia || loading) return;
    setLoading(true);
    setError("");
    try {
      const result = await adapter.loadMedia(message.id);
      if (result) setUrl(result);
      else setError("This attachment could not be decrypted on this device.");
    } finally {
      setLoading(false);
    }
  }

  if (message.kind === "image" && !media.simulated) {
    const safeImage =
      !media.mimetype ||
      ["image/png", "image/jpeg", "image/webp", "image/gif", "image/avif"].includes(
        media.mimetype,
      );
    return (
      <div className="mt-2 overflow-hidden rounded-[14px] border border-line bg-surface">
        {url && safeImage ? (
          <img
            src={url}
            alt={media.alt}
            className="block h-auto max-h-[360px] w-full object-contain"
          />
        ) : url ? (
          <div className="px-4 py-3">
            <p className="text-[13px] font-medium text-ink">Encrypted file</p>
            <a
              href={url}
              download={media.filename ?? "attachment"}
              className="mt-2 inline-block text-[12px] font-medium text-accent underline-offset-2 hover:underline"
            >
              Download decrypted file
            </a>
          </div>
        ) : (
          <div className="px-4 py-3">
            <p className="text-[13px] font-medium text-ink">Encrypted image</p>
            <p className="mt-1 text-[12px] leading-relaxed text-secondary">
              {media.alt}
            </p>
            <button
              type="button"
              onClick={() => void load()}
              disabled={loading || !media.loadable}
              className={buttonStyles("secondary", "sm", "mt-3")}
            >
              {loading ? "Decrypting…" : "Decrypt and open"}
            </button>
            {error ? <p className="mt-2 text-[11px] text-danger">{error}</p> : null}
          </div>
        )}
      </div>
    );
  }

  if (message.kind === "image") {
    return (
      <figure className="mt-2 overflow-hidden rounded-[14px] border border-line">
        <svg
          viewBox="0 0 320 220"
          role="img"
          aria-label={media.alt}
          className="block h-auto w-full"
        >
          <rect width="320" height="220" fill="#d9c9a5" />
          <circle cx="244" cy="58" r="30" fill="#099019" />
          <path d="M0 150c48-28 84-28 126 2s86 26 128-8 66-22 66-22v98H0z" fill="#6f7d58" />
          <path d="M0 178c52-22 92-18 132 8s92 18 128-8 60-8 60-8v50H0z" fill="#3f4a35" />
          <ellipse cx="158" cy="175" rx="56" ry="18" fill="#8a5a44" />
          <circle cx="132" cy="160" r="15" fill="#d98b2b" />
          <circle cx="160" cy="154" r="17" fill="#e0a03e" />
          <circle cx="188" cy="162" r="14" fill="#c97822" />
        </svg>
        <figcaption className="sr-only">{media.alt}</figcaption>
      </figure>
    );
  }

  if (message.kind === "file") {
    return (
      <div className="mt-2 flex items-center gap-3 rounded-[14px] border border-line bg-surface px-3.5 py-3">
        <FileText size={20} className="shrink-0 text-accent" aria-hidden="true" />
        <div className="min-w-0 flex-1">
          <p className="truncate text-[13px] font-medium text-ink">
            {media.filename ?? media.alt}
          </p>
          <p className="mt-0.5 font-mono text-[10px] text-muted">
            {media.sizeLabel ??
              (media.sizeBytes
                ? `${Math.round(media.sizeBytes / 1024)} KB`
                : "Attachment")}
          </p>
          {url ? (
            <a
              href={url}
              download={media.filename ?? "attachment"}
              className="mt-1 inline-block text-[11px] font-medium text-accent underline-offset-2 hover:underline"
            >
              Download decrypted file
            </a>
          ) : (
            <button
              type="button"
              onClick={() => void load()}
              disabled={loading || !media.loadable}
              className="mt-1 text-[11px] font-medium text-accent underline-offset-2 hover:underline disabled:text-muted"
            >
              {loading ? "Decrypting…" : "Decrypt file"}
            </button>
          )}
          {error ? <p className="mt-1 text-[11px] text-danger">{error}</p> : null}
        </div>
      </div>
    );
  }

  if (message.kind === "voice" && !media.simulated) {
    return (
      <div className="mt-2 rounded-[14px] border border-line bg-surface px-3.5 py-3">
        {url ? (
          <audio
            controls
            src={url}
            className="w-full"
            aria-label="Encrypted voice message"
          />
        ) : (
          <div className="flex items-center gap-3">
            <span className="grid size-10 shrink-0 place-items-center rounded-full border border-line text-muted">
              <Play size={16} aria-hidden="true" />
            </span>
            <div className="min-w-0 flex-1">
              <button
                type="button"
                onClick={() => void load()}
                disabled={loading || !media.loadable}
                className="text-[13px] font-medium text-ink disabled:text-muted"
              >
                {loading ? "Decrypting…" : "Decrypt voice note"}
              </button>
              <p className="mt-0.5 font-mono text-[10px] text-muted">
                {formatDuration(media.durationSeconds ?? 0)}
              </p>
            </div>
          </div>
        )}
        {error ? <p className="mt-2 text-[11px] text-danger">{error}</p> : null}
      </div>
    );
  }

  if (message.kind === "voice") {
    const duration = media.durationSeconds ?? 12;
    const bars = [6, 12, 18, 10, 22, 28, 14, 20, 9, 16, 24, 12, 18, 8, 14, 20];
    return (
      <div className="mt-2 flex items-center gap-3 rounded-[14px] border border-line bg-surface px-3.5 py-3">
        <button
          type="button"
          onClick={() => setPlaying((value) => !value)}
          aria-label={playing ? "Pause voice message" : "Play voice message"}
          className={buttonStyles("primary", "icon", "size-10 shrink-0")}
        >
          {playing ? (
            <Pause size={16} fill="currentColor" aria-hidden="true" />
          ) : (
            <Play size={16} fill="currentColor" aria-hidden="true" />
          )}
        </button>
        <span aria-hidden="true" className="flex h-8 flex-1 items-center gap-[3px]">
          {bars.map((height, index) => (
            <span
              key={`${height}-${index}`}
              className="w-[3px] rounded-full bg-secondary/70"
              style={{ height }}
            />
          ))}
        </span>
        <span className="shrink-0 font-mono text-[10px] text-muted">
          {formatDuration(duration)}
        </span>
      </div>
    );
  }

  return null;
}
