import { Check, Copy, Download, KeyRound, RotateCcw, WifiOff } from "lucide-react";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { Button, buttonStyles } from "../../components/Button";
import { Modal } from "../../components/Modal";
import { Toggle } from "../../components/Toggle";
import { useApp } from "../../core/settings/AppProvider";
import type { ThemePreference } from "../../core/settings/types";
import type {
  MatrixDeviceInfo,
  VerificationState,
} from "../../core/messaging/types";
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
    signOut,
  } = useApp();
  const [recoveryOpen, setRecoveryOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [recoveryReady, setRecoveryReady] = useState<boolean | null>(null);
  const [recoveryPassword, setRecoveryPassword] = useState("");
  const [realRecoveryKey, setRealRecoveryKey] = useState("");
  const [recoveryError, setRecoveryError] = useState("");
  const [recoveryBusy, setRecoveryBusy] = useState(false);
  const [notificationError, setNotificationError] = useState("");
  const [devices, setDevices] = useState<MatrixDeviceInfo[]>([]);
  const [deviceError, setDeviceError] = useState("");
  const [verification, setVerification] = useState<VerificationState>({ status: "idle" });
  const [verifyingDevice, setVerifyingDevice] = useState<string | null>(null);
  const [revokeTarget, setRevokeTarget] = useState<MatrixDeviceInfo | null>(null);
  const [signOutOpen, setSignOutOpen] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const [nameDraft, setNameDraft] = useState<string | null>(null);
  const shownName = nameDraft ?? profile.name;
  const demoRecoveryKey = useMemo(() => generateRecoveryKey(), []);
  const recoveryKey = snapshot.simulated ? demoRecoveryKey : realRecoveryKey;

  useEffect(() => {
    if (!adapter.listDevices || snapshot.connection !== "online") return;
    let cancelled = false;
    void adapter
      .listDevices()
      .then((list) => {
        if (!cancelled) setDevices(list);
      })
      .catch((error: unknown) => {
        if (!cancelled) {
          setDeviceError(
            error instanceof Error ? error.message : "Could not load devices.",
          );
        }
      });
    const unsubscribe = adapter.subscribeVerification?.(setVerification);
    return () => {
      cancelled = true;
      unsubscribe?.();
    };
  }, [adapter, snapshot.connection]);

  async function refreshDevices() {
    try {
      setDevices((await adapter.listDevices?.()) ?? []);
      setDeviceError("");
    } catch (error) {
      setDeviceError(
        error instanceof Error ? error.message : "Could not load devices.",
      );
    }
  }

  async function verifyDevice(deviceId: string) {
    setVerifyingDevice(deviceId);
    setDeviceError("");
    try {
      await adapter.startVerification?.(deviceId);
    } catch (error) {
      setDeviceError(
        error instanceof Error ? error.message : "Could not start verification.",
      );
      setVerifyingDevice(null);
    }
  }

  async function revokeDevice(deviceId: string) {
    try {
      await adapter.revokeDevice?.(deviceId);
      setRevokeTarget(null);
      await refreshDevices();
    } catch (error) {
      setDeviceError(
        error instanceof Error ? error.message : "Could not revoke the device.",
      );
    }
  }

  function closeVerification() {
    adapter.cancelVerification?.();
    setVerifyingDevice(null);
  }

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

      <Section title="Devices">
        <div className="space-y-1 py-2">
          {devices.length === 0 ? (
            <p className="text-[13px] leading-relaxed text-secondary">
              Device list is available when connected to the homeserver.
            </p>
          ) : null}
          {devices.map((device) => (
            <div
              key={device.deviceId}
              className="flex min-h-[64px] items-center justify-between gap-3 border-b border-line py-3"
            >
              <div className="min-w-0">
                <p className="truncate text-[14px] font-medium text-ink">
                  {device.current ? "This device" : device.displayName || "OpenMessage device"}
                </p>
                <p className="mt-0.5 truncate font-mono text-[10px] text-muted">
                  {device.deviceId}
                  {device.lastSeenTs
                    ? ` · seen ${new Date(device.lastSeenTs).toLocaleDateString()}`
                    : ""}
                </p>
              </div>
              {!device.current ? (
                <div className="flex shrink-0 gap-1">
                  <button
                    type="button"
                    onClick={() => void verifyDevice(device.deviceId)}
                    className="min-h-9 rounded-full border border-line px-3 text-[12px] font-medium text-ink hover:bg-raised"
                  >
                    Verify
                  </button>
                  <button
                    type="button"
                    onClick={() => setRevokeTarget(device)}
                    className="min-h-9 rounded-full px-2.5 text-[12px] text-danger hover:bg-danger/10"
                  >
                    Sign out
                  </button>
                </div>
              ) : null}
            </div>
          ))}
          {deviceError ? (
            <p className="py-2 text-[12px] text-danger">{deviceError}</p>
          ) : null}
          <button
            type="button"
            onClick={() => setSignOutOpen(true)}
            className="mt-2 min-h-10 rounded-full px-3 text-[12px] font-medium text-danger hover:bg-danger/10"
          >
            Sign out and clear this device
          </button>
        </div>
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
            GPL-3.0-only licensed. Part of the Kovina ecosystem. Not independently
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

      {verifyingDevice ||
      verification.status === "requested" ||
      verification.status === "ready" ||
      verification.status === "sas" ? (
        <Modal title="Verify a device" onClose={closeVerification}>
          {verification.status === "sas" ? (
            <>
              <p className="text-[14px] leading-relaxed text-secondary">
                Compare these seven emoji with the other device. Confirm only if
                every one matches.
              </p>
              <div className="mt-4 grid grid-cols-4 gap-3">
                {(verification.emoji ?? []).map(([emoji, name]) => (
                  <div key={name} className="text-center">
                    <span className="text-3xl" aria-hidden="true">{emoji}</span>
                    <span className="mt-1 block text-[10px] text-muted">{name}</span>
                  </div>
                ))}
              </div>
              <div className="mt-5 flex flex-wrap justify-end gap-2">
                <Button variant="ghost" onClick={closeVerification}>Cancel</Button>
                <Button
                  variant="danger"
                  onClick={() => adapter.mismatchVerification?.()}
                >
                  They don’t match
                </Button>
                <Button onClick={() => void adapter.confirmVerification?.()}>
                  They match
                </Button>
              </div>
            </>
          ) : verification.status === "done" ? (
            <div>
              <p className="text-[14px] text-ink">Device verified.</p>
              <Button className="mt-4" onClick={closeVerification}>Close</Button>
            </div>
          ) : verification.status === "error" || verification.status === "cancelled" ? (
            <div>
              <p className="text-[14px] text-danger">
                {verification.error ?? "Verification did not complete."}
              </p>
              <Button variant="secondary" className="mt-4" onClick={closeVerification}>
                Close
              </Button>
            </div>
          ) : (
            <div>
              <p className="text-[14px] leading-relaxed text-secondary">
                Confirm the verification request on your other device. Keep both
                devices nearby.
              </p>
              <div className="mt-4 flex justify-end gap-2">
                <Button variant="ghost" onClick={closeVerification}>
                  Cancel
                </Button>
                <Button onClick={() => void adapter.acceptVerification?.()}>
                  Accept request
                </Button>
              </div>
            </div>
          )}
        </Modal>
      ) : null}

      {revokeTarget ? (
        <Modal title="Sign out this device?" onClose={() => setRevokeTarget(null)}>
          <p className="text-[14px] leading-relaxed text-secondary">
            {revokeTarget.displayName || revokeTarget.deviceId} will lose its
            session. It will need to sign in again.
          </p>
          <div className="mt-5 flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setRevokeTarget(null)}>Keep</Button>
            <Button
              variant="danger"
              onClick={() => void revokeDevice(revokeTarget.deviceId)}
            >
              Sign out device
            </Button>
          </div>
        </Modal>
      ) : null}

      {signOutOpen ? (
        <Modal title="Sign out and clear this device?" onClose={() => setSignOutOpen(false)}>
          <p className="text-[14px] leading-relaxed text-secondary">
            This revokes this session and removes the encrypted local timeline,
            outbox and cached media references from this browser. Your key backup
            remains on the homeserver.
          </p>
          <div className="mt-5 flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setSignOutOpen(false)}>Stay</Button>
            <Button variant="danger" onClick={() => void signOut()}>
              Sign out and clear
            </Button>
          </div>
        </Modal>
      ) : null}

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
