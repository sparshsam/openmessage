import { Download, Share, Smartphone, X } from "lucide-react";
import { useState } from "react";
import { Button } from "../../components/Button";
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
              <Button size="sm" onClick={() => void install()}>
                <Smartphone size={15} aria-hidden="true" />
                Install
              </Button>
            ) : (
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setShowHelp(true)}
              >
                <Share size={15} aria-hidden="true" />
                {ios ? "Add to Home Screen" : "How to install"}
              </Button>
            )}
            {allowDismiss ? (
              <Button variant="ghost" size="sm" onClick={() => setDismissed(true)}>
                Not now
              </Button>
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
