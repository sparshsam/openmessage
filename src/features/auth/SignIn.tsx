import { KeyRound } from "lucide-react";
import { useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { Button } from "../../components/Button";
import { SealMark } from "../../components/SealMark";
import { useApp } from "../../core/settings/AppProvider";
import { validateLocalpart } from "../../core/identity/localpart";

export function SignIn() {
  const { onboarded, adapter, completeOnboarding } = useApp();
  const navigate = useNavigate();
  const [step, setStep] = useState<"credentials" | "restore">("credentials");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [recoveryKey, setRecoveryKey] = useState("");
  const [name, setName] = useState("You");
  const [hasBackup, setHasBackup] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [restored, setRestored] = useState(false);

  if (onboarded) return <Navigate to="/chats" replace />;

  if (!adapter.loginAccount) {
    return (
      <div className="grid min-h-dvh place-items-center bg-canvas px-6 text-center">
        <div>
          <p className="text-[18px] text-ink">Sign-in is available in Matrix mode.</p>
          <Link to="/onboarding" className="mt-4 inline-block text-[13px] text-accent">
            Back to onboarding
          </Link>
        </div>
      </div>
    );
  }

  async function signIn() {
    if (busy) return;
    const usernameError = validateLocalpart(username);
    if (usernameError) {
      setError(usernameError);
      return;
    }
    if (!password) {
      setError("Enter your passphrase.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      await adapter.loginAccount?.({ username, password });
      const displayName = (await adapter.getDisplayName?.()) ?? "You";
      const safeName = displayName.startsWith("@") ? "You" : displayName;
      setName(safeName);
      const backup = (await adapter.hasAccountRecovery?.()) ?? false;
      setHasBackup(backup);
      setStep("restore");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Sign-in failed.");
    } finally {
      setBusy(false);
    }
  }

  async function restore() {
    if (!recoveryKey.trim()) {
      setError("Enter the recovery key you saved on another device.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      await adapter.restoreRecoveryKey?.(recoveryKey);
      setRestored(true);
    } catch (caught) {
      setError(
        caught instanceof Error
          ? caught.message
          : "Could not restore from this recovery key.",
      );
    } finally {
      setBusy(false);
    }
  }

  function finish() {
    completeOnboarding(name);
    navigate("/chats", { replace: true });
  }

  return (
    <main className="flex min-h-dvh flex-col bg-canvas px-6 pb-8 pt-8 sm:px-8">
      <div className="mx-auto flex w-full max-w-md items-center justify-between">
        <span className="flex items-baseline gap-1.5">
          <span className="text-[15px] font-black tracking-[-0.05em] text-ink">OPEN</span>
          <span className="text-[15px] font-light tracking-[-0.02em] text-secondary">
            Message
          </span>
        </span>
        <span className="font-mono text-[9px] uppercase tracking-[0.14em] text-muted">
          Existing account
        </span>
      </div>

      <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center py-10">
        {step === "credentials" ? (
          <div className="message-in">
            <SealMark className="mb-7 size-14" />
            <h1 className="text-[36px] font-semibold leading-[0.98] tracking-[-0.055em] text-ink">
              Welcome back.
            </h1>
            <p className="mt-4 text-[15px] leading-relaxed text-secondary">
              Sign in with the account you created from your invitation.
            </p>
            <label htmlFor="signin-username" className="mt-6 block font-mono text-[10px] tracking-[0.1em] text-muted">
              Username
            </label>
            <input
              id="signin-username"
              value={username}
              onChange={(event) => {
                setUsername(event.target.value);
                setError("");
              }}
              autoCapitalize="none"
              autoComplete="username"
              className="mt-2 w-full rounded-[14px] border border-line bg-surface px-4 py-3.5 text-[15px] text-ink placeholder:text-muted focus:border-accent focus:outline-none"
            />
            <label htmlFor="signin-password" className="mt-4 block font-mono text-[10px] tracking-[0.1em] text-muted">
              Passphrase
            </label>
            <input
              id="signin-password"
              type="password"
              value={password}
              onChange={(event) => {
                setPassword(event.target.value);
                setError("");
              }}
              autoComplete="current-password"
              className="mt-2 w-full rounded-[14px] border border-line bg-surface px-4 py-3.5 text-[15px] text-ink placeholder:text-muted focus:border-accent focus:outline-none"
            />
            {error ? <p className="mt-2 text-[12px] text-danger">{error}</p> : null}
            <Button className="mt-6 w-full" size="lg" onClick={() => void signIn()} disabled={busy}>
              {busy ? "Signing in…" : "Sign in"}
            </Button>
            <Link
              to="/onboarding"
              className="mt-4 block text-center text-[12px] text-muted hover:text-ink"
            >
              I have an invitation instead
            </Link>
          </div>
        ) : (
          <div className="message-in">
            <KeyRound className="mb-7 size-10 text-accent" aria-hidden="true" />
            <h1 className="text-[36px] font-semibold leading-[0.98] tracking-[-0.055em] text-ink">
              Restore your history.
            </h1>
            <p className="mt-4 text-[15px] leading-relaxed text-secondary">
              {hasBackup
                ? "Enter the recovery key you saved when this account was created. It unlocks the encrypted key backup for this device."
                : "No key backup is configured for this account. You can open the table, but older encrypted history may not be readable on this device."}
            </p>
            {hasBackup ? (
              <>
                <label htmlFor="recovery-key" className="mt-6 block font-mono text-[10px] tracking-[0.1em] text-muted">
                  Recovery key
                </label>
                <textarea
                  id="recovery-key"
                  value={recoveryKey}
                  onChange={(event) => {
                    setRecoveryKey(event.target.value);
                    setError("");
                  }}
                  rows={2}
                  autoCapitalize="none"
                  autoCorrect="off"
                  spellCheck={false}
                  placeholder="XXXX XXXX XXXX …"
                  className="mt-2 w-full resize-none rounded-[14px] border border-line bg-surface px-4 py-3 font-mono text-[13px] leading-relaxed tracking-[0.04em] text-ink placeholder:text-muted focus:border-accent focus:outline-none"
                />
                {restored ? (
                  <p className="mt-2 text-[12px] text-accent">
                    History restored on this device.
                  </p>
                ) : null}
                {error ? <p className="mt-2 text-[12px] text-danger">{error}</p> : null}
                <Button
                  className="mt-4 w-full"
                  size="lg"
                  onClick={() => void restore()}
                  disabled={busy}
                >
                  {busy ? "Restoring…" : "Restore this device"}
                </Button>
              </>
            ) : null}
            <Button
              variant="ghost"
              className="mt-3 w-full"
              onClick={finish}
            >
              {hasBackup && !restored
                ? "Continue without restoring history"
                : "Open the table"}
            </Button>
          </div>
        )}
      </div>
      <p className="mx-auto w-full max-w-md text-center font-mono text-[9px] leading-relaxed tracking-[0.04em] text-muted">
        Messages remain end-to-end encrypted. The recovery key is never sent to
        the homeserver in readable form.
      </p>
    </main>
  );
}
