import { Check, Copy, Download, KeyRound, RotateCcw, WifiOff } from "lucide-react";
import { useMemo, useState, type ReactNode } from "react";
import { Button, buttonStyles } from "../../components/Button";
import { Modal } from "../../components/Modal";
import { Toggle } from "../../components/Toggle";
import { useApp } from "../../core/settings/AppProvider";
import type { ThemePreference } from "../../core/settings/types";
import { generateRecoveryKey } from "../../core/utils/format";
import { InstallCard } from "../install/InstallCard";

const themes: Array<{ value: ThemePreference; label: string }> = [
  { value: "system", label: "Device" },
  { value: "dark", label: "Dark" },
  { value: "light", label: "Light" },
];

export function SettingsView() {
  const {
    profile,
    setProfileName,
    theme,
    setTheme,
    settings,
    updateSettings,
    snapshot,
    adapter,
    resetDemo,
  } = useApp();
  const [recoveryOpen, setRecoveryOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [recoveryReady, setRecoveryReady] = useState<boolean | null>(null);
  const [recoveryPassword, setRecoveryPassword] = useState("");
  const [realRecoveryKey, setRealRecoveryKey] = useState("");
  const [recoveryError, setRecoveryError] = useState("");
  const [recoveryBusy, setRecoveryBusy] = useState(false);
  const [notificationError, setNotificationError] = useState("");
  const [confirmReset, setConfirmReset] = useState(false);
  const [nameDraft, setNameDraft] = useState<string | null>(null);
  const shownName = nameDraft ?? profile.name;
  const demoRecoveryKey = useMemo(() => generateRecoveryKey(), []);
  const recoveryKey = snapshot.simulated ? demoRecoveryKey : realRecoveryKey;

  async function toggleNotifications(next: boolean) {
    setNotificationError("");
    if (!next) {
      await adapter.disablePush?.();
      updateSettings({ notifications: false });
      return;
    }
    if (adapter.enablePush) {
      try {
        await adapter.enablePush();
        updateSettings({ notifications: true });
      } catch (error) {
        setNotificationError(
          error instanceof Error
            ? error.message
            : "Could not enable notifications.",
        );
      }
    } else {
      updateSettings({ notifications: true });
    }
  }

  function openRecovery() {
    setRecoveryOpen(true);
    setRecoveryError("");
    if (!snapshot.simulated && adapter.hasRecovery) {
      void adapter.hasRecovery().then(setRecoveryReady);
    }
  }

  async function setUpRecovery() {
    if (!adapter.setupRecovery) return;
    setRecoveryBusy(true);
    setRecoveryError("");
    try {
      const key = await adapter.setupRecovery(recoveryPassword);
      setRealRecoveryKey(key);
      setRecoveryReady(true);
    } catch (error) {
      setRecoveryError(
        error instanceof Error ? error.message : "Could not set up recovery.",
      );
    } finally {
      setRecoveryBusy(false);
    }
  }

  function copyRecoveryKey() {
    void navigator.clipboard
      ?.writeText(recoveryKey)
      .then(() => setCopied(true))
      .catch(() => setCopied(false));
  }

  return (
    <div className="mx-auto w-full max-w-2xl px-5 pb-24 pt-8 lg:px-10 lg:pb-14">
      <div>
        <h1 className="text-[32px] font-semibold tracking-[-0.045em] text-ink">
          Settings
        </h1>
        <p className="mt-2 text-[14px] text-secondary">
          Quiet controls for your corner of the table.
        </p>
      </div>

      <Section title="You">
        <div className="flex items-center justify-between gap-4 py-3">
          <div className="min-w-0 flex-1">
            <label
              htmlFor="display-name"
              className="block text-[15px] font-medium text-ink"
            >
              Display name
            </label>
            <p className="mt-0.5 text-[13px] text-secondary">
              How your name appears to the family.
            </p>
          </div>
          <input
            id="display-name"
            value={shownName}
            maxLength={40}
            onChange={(event) => setNameDraft(event.target.value)}
            onBlur={() => {
              if (nameDraft !== null) setProfileName(nameDraft);
              setNameDraft(null);
            }}
            className="min-h-11 w-36 rounded-[12px] border border-line bg-surface px-3 text-right text-[14px] text-ink focus:border-accent focus:outline-none"
          />
        </div>
      </Section>

      <Section title="Appearance">
        <div className="py-3">
          <p className="text-[15px] font-medium text-ink">Theme</p>
          <p className="mt-0.5 text-[13px] text-secondary">
            Dark is the primary design. Light is its own paper, not an inversion.
          </p>
          <div
            role="radiogroup"
            aria-label="Theme"
            className="mt-3 inline-flex rounded-full border border-line bg-surface p-1"
          >
            {themes.map((option) => (
              <button
                key={option.value}
                type="button"
                role="radio"
                aria-checked={theme === option.value}
                onClick={() => setTheme(option.value)}
                className={
                  theme === option.value
                    ? buttonStyles("primary", "sm")
                    : buttonStyles("ghost", "sm")
                }
              >
                {option.label}
              </button>
            ))}
          </div>
        </div>
      </Section>

      <Section title="Notifications and privacy">
        <Toggle
          label="Notifications"
          description={
            snapshot.simulated
              ? "Off until you enable them. In the Matrix build this asks for web push permission."
              : "Off until you enable them. Enabling registers this device with the homeserver's push gateway."
          }
          checked={settings.notifications}
          onChange={(next) => void toggleNotifications(next)}
        />
        {notificationError ? (
          <p className="pb-2 text-[12px] text-danger">{notificationError}</p>
        ) : null}
        <Toggle
          label="Read receipts"
          description="Let the family see when you have read a message."
          checked={settings.readReceipts}
          onChange={(readReceipts) => updateSettings({ readReceipts })}
        />
        <Toggle
          label="Typing indicators"
          description="Show when you are writing. Can be turned off at any time."
          checked={settings.typingIndicators}
          onChange={(typingIndicators) => updateSettings({ typingIndicators })}
        />
        <Toggle
          label="Haptics"
          description="A short tap when a message leaves your device, where supported."
          checked={settings.haptics}
          onChange={(haptics) => updateSettings({ haptics })}
        />
      </Section>

      <Section title="Media and storage">
        <div className="py-3">
          <p className="text-[15px] font-medium text-ink">Download media</p>
          <p className="mt-0.5 text-[13px] text-secondary">
            Large photos and voice notes are kept on this device only when you
            choose.
          </p>
          <div className="mt-3 inline-flex rounded-full border border-line bg-surface p-1">
            {(["wifi", "always", "never"] as const).map((option) => (
              <button
                key={option}
                type="button"
                aria-pressed={settings.autoDownloadMedia === option}
                onClick={() => updateSettings({ autoDownloadMedia: option })}
                className={
                  settings.autoDownloadMedia === option
                    ? buttonStyles("primary", "sm")
                    : buttonStyles("ghost", "sm")
                }
              >
                {option === "wifi" ? "Wi-Fi" : option === "always" ? "Always" : "Never"}
              </button>
            ))}
          </div>
        </div>
        <div className="flex min-h-[56px] items-center justify-between gap-4 border-t border-line py-3">
          <div>
            <p className="text-[15px] font-medium text-ink">Local storage</p>
            <p className="mt-0.5 text-[13px] text-secondary">
              Recent messages and a small media cache. Browser storage is
              best-effort.
            </p>
          </div>
          <span className="shrink-0 font-mono text-[10px] text-muted">
            IndexedDB
          </span>
        </div>
      </Section>

      <Section title="Recovery">
        <button
          type="button"
          onClick={openRecovery}
          className="flex min-h-[56px] w-full items-center justify-between gap-4 py-3 text-left"
        >
          <span>
            <span className="block text-[15px] font-medium text-ink">
              Recovery key
            </span>
            <span className="mt-0.5 block text-[13px] text-secondary">
              Restore encrypted history on a new device.
            </span>
          </span>
          <KeyRound size={18} className="shrink-0 text-muted" aria-hidden="true" />
        </button>
      </Section>

      <Section title="Install and updates">
        <div className="py-3">
          <InstallCard allowDismiss={false} />
        </div>
        <button
          type="button"
          onClick={() => window.location.reload()}
          className="flex min-h-[56px] w-full items-center justify-between gap-4 border-t border-line py-3 text-left"
        >
          <span>
            <span className="block text-[15px] font-medium text-ink">
              App updates
            </span>
            <span className="mt-0.5 block text-[13px] text-secondary">
              OpenMessage updates when you reopen it. Reload to check now.
            </span>
          </span>
          <Download size={18} className="shrink-0 text-muted" aria-hidden="true" />
        </button>
      </Section>

      <Section title="Developer">
        <Toggle
          label="Simulate offline"
          description="Queues outgoing messages and shows the offline state."
          checked={snapshot.connection === "offline"}
          onChange={(offline) => adapter.setOnline(!offline)}
        />
        <div className="flex items-center justify-between gap-4 border-t border-line py-4">
          <div>
            <p className="text-[15px] font-medium text-ink">Reset demo</p>
            <p className="mt-0.5 text-[13px] text-secondary">
              Clears onboarding, local messages and queued sends.
            </p>
          </div>
          <Button variant="danger" size="sm" onClick={() => setConfirmReset(true)}>
            <RotateCcw size={14} aria-hidden="true" />
            Reset
          </Button>
        </div>
      </Section>

      <Section title="About">
        <div className="space-y-2 py-3 text-[13px] leading-relaxed text-secondary">
          <p>
            OpenMessage <span className="font-mono text-[11px]">0.1.0</span> ·
            Kovina Open Collection
          </p>
          <p>
            MIT licensed. Part of the Kovina ecosystem. Not independently
            security-audited.
          </p>
          <p className="flex items-center gap-2 font-mono text-[10px] text-muted">
            <WifiOff size={13} aria-hidden="true" />
            {snapshot.simulated
              ? "Simulated build. No messages are sent or encrypted."
              : "Connected to your private homeserver. Messages are end-to-end encrypted."}
          </p>
        </div>
      </Section>

      {recoveryOpen ? (
        <Modal title="Recovery key" onClose={() => setRecoveryOpen(false)}>
          {snapshot.simulated ? (
            <>
              <p className="text-[14px] leading-relaxed text-secondary">
                This demo key is not connected to a homeserver. In the Matrix
                build, this key restores encrypted history after a device
                replacement. Keep it somewhere safe and offline. Anyone with it
                can read your backed-up history.
              </p>
              <div className="mt-4 rounded-[14px] border border-line bg-canvas p-4">
                <p className="break-words font-mono text-[13px] leading-relaxed tracking-[0.04em] text-ink">
                  {recoveryKey}
                </p>
              </div>
              <button
                type="button"
                onClick={copyRecoveryKey}
                className="mt-4 inline-flex min-h-11 items-center gap-2 rounded-full bg-raised px-4 text-[13px] font-semibold text-ink"
              >
                {copied ? (
                  <Check size={15} aria-hidden="true" />
                ) : (
                  <Copy size={15} aria-hidden="true" />
                )}
                {copied ? "Copied" : "Copy key"}
              </button>
            </>
          ) : recoveryReady && realRecoveryKey ? (
            <>
              <p className="text-[14px] leading-relaxed text-secondary">
                Save this key now. It is shown once and is not stored anywhere
                readable by the homeserver.
              </p>
              <div className="mt-4 rounded-[14px] border border-line bg-canvas p-4">
                <p className="break-words font-mono text-[13px] leading-relaxed tracking-[0.04em] text-ink">
                  {realRecoveryKey}
                </p>
              </div>
              <button
                type="button"
                onClick={copyRecoveryKey}
                className="mt-4 inline-flex min-h-11 items-center gap-2 rounded-full bg-raised px-4 text-[13px] font-semibold text-ink"
              >
                {copied ? <Check size={15} /> : <Copy size={15} />}
                {copied ? "Copied" : "Copy key"}
              </button>
            </>
          ) : recoveryReady ? (
            <p className="text-[14px] leading-relaxed text-secondary">
              Recovery is already set up for this account. The recovery key was
              shown when it was created; it cannot be retrieved again. If you
              lost it, another signed-in device can share keys during device
              verification.
            </p>
          ) : (
            <>
              <p className="text-[14px] leading-relaxed text-secondary">
                Recovery is not set up yet. This creates encrypted key storage
                and a recovery key. You will see the key once.
              </p>
              <input
                type="password"
                value={recoveryPassword}
                onChange={(event) => setRecoveryPassword(event.target.value)}
                autoComplete="current-password"
                placeholder="Confirm your passphrase"
                aria-label="Confirm your passphrase to set up recovery"
                className="mt-3 w-full rounded-[12px] border border-line bg-canvas px-3 py-2.5 text-[13px] text-ink placeholder:text-muted focus:border-accent focus:outline-none"
              />
              <Button
                className="mt-3"
                onClick={() => void setUpRecovery()}
                disabled={recoveryBusy || !recoveryPassword}
              >
                {recoveryBusy ? "Setting up…" : "Set up recovery"}
              </Button>
              {recoveryError ? (
                <p className="mt-2 text-[12px] text-danger">{recoveryError}</p>
              ) : null}
            </>
          )}
        </Modal>
      ) : null}

      {confirmReset ? (
        <Modal title="Reset the demo?" onClose={() => setConfirmReset(false)}>
          <p className="text-[14px] leading-relaxed text-secondary">
            This clears onboarding, local messages and queued sends on this
            device. The synthetic seed messages return.
          </p>
          <div className="mt-5 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setConfirmReset(false)}
              className="min-h-11 rounded-full px-4 text-[13px] text-secondary"
            >
              Keep my data
            </button>
            <button
              type="button"
              onClick={() => void resetDemo()}
              className="min-h-11 rounded-full bg-danger/10 px-4 text-[13px] font-semibold text-danger"
            >
              Reset demo
            </button>
          </div>
        </Modal>
      ) : null}
    </div>
  );
}

function Section({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <section className="mt-8 border-t border-line pt-1">
      <h2 className="pt-5 font-mono text-[10px] tracking-[0.12em] text-muted">
        {title}
      </h2>
      <div className="mt-1">{children}</div>
    </section>
  );
}
