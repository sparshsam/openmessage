import { Download, Share, Smartphone, X } from "lucide-react";
import { useState } from "react";
import { Modal } from "../../components/Modal";
import { usePwaInstall } from "../../core/pwa/usePwaInstall";
import { useLocalStorage } from "../../core/settings/useLocalStorage";

export function InstallCard({
  compact = false,
  allowDismiss = true,
}: {
  compact?: boolean;
  allowDismiss?: boolean;
}) {
  const { canInstall, installed, ios, install } = usePwaInstall();
  const [dismissed, setDismissed] = useLocalStorage(
    "openmessage.installDismissed",
    false,
  );
  const [showHelp, setShowHelp] = useState(false);

  if (installed || (dismissed && allowDismiss)) return null;

  return (
    <>
      <div className="flex items-start gap-3 rounded-[18px] border border-line bg-surface p-4">
        <span className="grid size-10 shrink-0 place-items-center rounded-full bg-accent-wash text-accent">
          <Download size={18} aria-hidden="true" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-[14px] font-medium text-ink">
            Keep OpenMessage on your home screen
          </p>
          {!compact ? (
            <p className="mt-1 text-[13px] leading-relaxed text-secondary">
              It opens like an app, keeps your recent messages available offline,
              and can show web push notifications.
            </p>
          ) : null}
          <div className="mt-3 flex flex-wrap items-center gap-2">
            {canInstall ? (
              <button
                type="button"
                onClick={() => void install()}
                className="inline-flex min-h-10 items-center gap-2 rounded-full bg-accent-fill px-4 py-2 text-[13px] font-semibold text-accent-ink"
              >
                <Smartphone size={15} aria-hidden="true" />
                Install
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setShowHelp(true)}
                className="inline-flex min-h-10 items-center gap-2 rounded-full bg-raised px-4 py-2 text-[13px] font-semibold text-ink"
              >
                <Share size={15} aria-hidden="true" />
                {ios ? "Add to Home Screen" : "How to install"}
              </button>
            )}
            {allowDismiss ? (
              <button
                type="button"
                onClick={() => setDismissed(true)}
                className="min-h-10 rounded-full px-3 text-[13px] text-muted hover:text-secondary"
              >
                Not now
              </button>
            ) : null}
          </div>
        </div>
        {allowDismiss ? (
          <button
            type="button"
            aria-label="Dismiss install reminder"
            onClick={() => setDismissed(true)}
            className="grid size-8 shrink-0 place-items-center rounded-full text-muted hover:bg-raised hover:text-ink"
          >
            <X size={15} aria-hidden="true" />
          </button>
        ) : null}
      </div>

      {showHelp ? (
        <Modal title="Install OpenMessage" onClose={() => setShowHelp(false)}>
          <ol className="space-y-4 text-[14px] leading-relaxed text-secondary">
            <li>
              <span className="font-medium text-ink">On iPhone or iPad:</span> open
              this page in Safari, tap the Share button, then choose “Add to Home
              Screen”.
            </li>
            <li>
              <span className="font-medium text-ink">On Android:</span> open the
              browser menu and choose “Install app” or “Add to Home screen”.
            </li>
            <li>
              <span className="font-medium text-ink">After installing:</span> open
              OpenMessage from the home screen. Web push only works from the
              installed app.
            </li>
          </ol>
        </Modal>
      ) : null}
    </>
  );
}
