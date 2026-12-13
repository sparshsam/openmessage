import { RefreshCw, X } from "lucide-react";
import { useState } from "react";
import { usePwaUpdate } from "../core/pwa/usePwaUpdate";

export function UpdatePrompt() {
  const { needRefresh, reload } = usePwaUpdate();
  const [dismissed, setDismissed] = useState(false);

  if (!needRefresh || dismissed) return null;

  return (
    <div
      role="status"
      className="fixed inset-x-4 bottom-[calc(72px+env(safe-area-inset-bottom))] z-40 mx-auto flex max-w-md items-center gap-3 rounded-[16px] border border-line bg-surface px-4 py-3 shadow-lg lg:bottom-6"
    >
      <p className="min-w-0 flex-1 text-[13px] text-secondary">
        A new version is ready.
      </p>
      <button
        type="button"
        onClick={reload}
        className="inline-flex min-h-9 items-center gap-1.5 rounded-full bg-accent-fill px-3.5 text-[12px] font-semibold text-accent-ink"
      >
        <RefreshCw size={13} aria-hidden="true" />
        Reload
      </button>
      <button
        type="button"
        onClick={() => setDismissed(true)}
        aria-label="Dismiss update notice"
        className="grid size-8 place-items-center rounded-full text-muted hover:bg-raised hover:text-ink"
      >
        <X size={14} aria-hidden="true" />
      </button>
    </div>
  );
}
