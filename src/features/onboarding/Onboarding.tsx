import { Check, ChevronLeft, Copy, KeyRound, ShieldCheck } from "lucide-react";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { Button } from "../../components/Button";
import { SealMark } from "../../components/SealMark";
import { SimulatedBadge } from "../../components/Badges";
import { useApp } from "../../core/settings/AppProvider";
import { validateLocalpart } from "../../core/identity/localpart";
import { validateInviteToken } from "../../core/identity/invite";
import { generateRecoveryKey } from "../../core/utils/format";
import { InstallCard } from "../install/InstallCard";

const DEMO_TOKEN = "OM-DEMO-2026";

export function Onboarding() {
  const { onboarded, completeOnboarding, adapter, profile, snapshot, setProfileName } = useApp();
  const navigate = useNavigate();
  const matrixMode = Boolean(adapter.registerAccount);
  const [step, setStep] = useState(0);
  const [token, setToken] = useState("");
  const [tokenError, setTokenError] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState(profile.name === "You" ? "" : profile.name);
  const [nameError, setNameError] = useState("");
  const [savedKey, setSavedKey] = useState(false);
  const [copied, setCopied] = useState(false);
  const [busy, setBusy] = useState(false);
  const [matrixRecoveryKey, setMatrixRecoveryKey] = useState("");
  const [recoveryError, setRecoveryError] = useState("");
  const simulatedRecoveryKey = useMemo(() => generateRecoveryKey(), []);
  const recoveryKey = matrixMode ? matrixRecoveryKey : simulatedRecoveryKey;

  useEffect(() => {
    if (
      !matrixMode ||
      snapshot.connection !== "online" ||
      !adapter.isAuthenticated?.()
    ) {
      return;
    }
    void (async () => {
      const ready = (await adapter.hasRecovery?.()) ?? false;
      const displayName = await adapter.getDisplayName?.();
      if (displayName && !displayName.startsWith("@")) {
        setName(displayName);
        setProfileName(displayName);
      }
      setStep(ready ? 5 : 4);
    })();
  }, [adapter, matrixMode, setProfileName, snapshot.connection]);

  if (onboarded) {
    return <Navigate to="/chats" replace />;
  }

  async function next() {
    if (busy) return;

    if (step === 2) {
      const validation = validateInviteToken(token);
      if (!validation.valid) {
        setTokenError(validation.error ?? "Check the token and try again.");
        return;
      }
      if (matrixMode) {
        const usernameError = validateLocalpart(username);
        if (usernameError) {
          setTokenError(usernameError);
          return;
        }
        if (password.length < 10) {
          setTokenError("Use a passphrase of at least 10 characters.");
          return;
        }
      }
      setTokenError("");
      setBusy(true);
      try {
        if (matrixMode) {
          const result = await adapter.registerAccount!({
            token: validation.normalized,
            username,
            password,
          });
          setMatrixRecoveryKey(result.recoveryKey ?? "");
          setRecoveryError(result.recoveryError ?? "");
        }
        setStep(3);
      } catch (error) {
        setTokenError(
          error instanceof Error ? error.message : "Could not create the account.",
        );
      } finally {
        setBusy(false);
      }
      return;
    }

    if (step === 3) {
      if (!name.trim()) {
        setNameError("Add the name your family will recognize.");
        return;
      }
      setNameError("");
      if (matrixMode) {
        setBusy(true);
        try {
          await adapter.setDisplayName?.(name.trim());
          setProfileName(name.trim());
        } catch (error) {
          setNameError(
            error instanceof Error ? error.message : "Could not save your name.",
          );
          setBusy(false);
          return;
        }
        setBusy(false);
      }
      setStep(4);
      return;
    }

    if (step === 4) {
      if (matrixMode && !matrixRecoveryKey) {
        await retryRecovery();
        return;
      }
      setStep(5);
      return;
    }

    setStep((value) => Math.min(value + 1, 5));
  }

  async function retryRecovery() {
    if (!adapter.setupRecovery) return;
    setBusy(true);
    setRecoveryError("");
    try {
      const key = await adapter.setupRecovery(password);
      setMatrixRecoveryKey(key);
      setSavedKey(false);
    } catch (error) {
      setRecoveryError(
        error instanceof Error ? error.message : "Could not set up recovery.",
      );
    } finally {
      setBusy(false);
    }
  }

  function finish() {
    completeOnboarding(name);
    navigate("/chats", { replace: true });
  }

  function copyKey() {
    void navigator.clipboard
      ?.writeText(recoveryKey)
      .then(() => setCopied(true))
      .catch(() => setCopied(false));
  }

  return (
    <main className="flex min-h-dvh flex-col bg-canvas px-6 pb-8 pt-8 sm:px-8">
      <div className="mx-auto flex w-full max-w-md items-center justify-between">
        <span className="flex items-baseline gap-1.5">
          <span className="text-[15px] font-black tracking-[-0.05em] text-ink">
            OPEN
          </span>
          <span className="text-[15px] font-light tracking-[-0.02em] text-secondary">
            Message
          </span>
        </span>
        {matrixMode ? (
          <span className="font-mono text-[9px] uppercase tracking-[0.14em] text-muted">
            Invitation-only
          </span>
        ) : (
          <SimulatedBadge />
        )}
      </div>

      <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center py-10">
        <div className="mb-8 flex items-center justify-between">
          <span className="font-mono text-[10px] tracking-[0.14em] text-muted">
            0{step + 1} / 06
          </span>
          {step > 0 && step < 5 && !(matrixMode && step >= 3) ? (
            <button
              type="button"
              onClick={() => setStep((value) => Math.max(0, value - 1))}
              className="inline-flex min-h-9 items-center gap-1 rounded-full px-2 text-[12px] text-secondary hover:text-ink"
            >
              <ChevronLeft size={14} aria-hidden="true" />
              Back
            </button>
          ) : null}
        </div>

        <div key={step} className="message-in">
          {step === 0 ? <Welcome /> : null}
          {step === 1 ? <Install /> : null}
          {step === 2 ? (
            <Invite
              matrixMode={matrixMode}
              token={token}
              setToken={(value) => {
                setToken(value);
                setTokenError("");
              }}
              username={username}
              setUsername={(value) => {
                setUsername(value);
                setTokenError("");
              }}
              password={password}
              setPassword={(value) => {
                setPassword(value);
                setTokenError("");
              }}
              error={tokenError}
              useDemo={() => {
                setToken(DEMO_TOKEN);
                setTokenError("");
              }}
            />
          ) : null}
          {step === 3 ? (
            <Profile
              name={name}
              setName={(value) => {
                setName(value);
                setNameError("");
              }}
              error={nameError}
            />
          ) : null}
          {step === 4 ? (
            <Recovery
              matrixMode={matrixMode}
              recoveryKey={recoveryKey}
              recoveryError={recoveryError}
              busy={busy}
              password={password}
              setPassword={setPassword}
              onRetry={() => void retryRecovery()}
              copied={copied}
              onCopy={copyKey}
              saved={savedKey}
              onSaved={setSavedKey}
            />
          ) : null}
          {step === 5 ? <Done name={name} matrixMode={matrixMode} /> : null}
        </div>
      </div>

      <div className="mx-auto w-full max-w-md">
        {step === 0 ? (
          <PrimaryButton onClick={() => void next()}>Begin</PrimaryButton>
        ) : null}
        {step === 1 ? (
          <PrimaryButton onClick={() => void next()}>Continue</PrimaryButton>
        ) : null}
        {step === 2 ? (
          <PrimaryButton
            onClick={() => void next()}
            disabled={busy}
          >
            {busy
              ? "Creating account…"
              : matrixMode
                ? "Create account"
                : "Check invitation"}
          </PrimaryButton>
        ) : null}
        {step === 3 ? (
          <PrimaryButton onClick={() => void next()} disabled={busy}>
            {busy ? "Saving…" : "Continue"}
          </PrimaryButton>
        ) : null}
        {step === 4 ? (
          <PrimaryButton
            onClick={() => void next()}
            disabled={!savedKey || !recoveryKey || busy}
          >
            Continue
          </PrimaryButton>
        ) : null}
        {step === 5 ? (
          <PrimaryButton onClick={finish}>Open the table</PrimaryButton>
        ) : null}
        <p className="mt-4 text-center font-mono text-[9px] leading-relaxed tracking-[0.04em] text-muted">
          {matrixMode
            ? "Invitation-only. Messages are end-to-end encrypted on the homeserver."
            : "Synthetic setup. No account is created and no messages are encrypted."}
        </p>
      </div>
    </main>
  );
}

function StepTitle({ children }: { children: ReactNode }) {
  return (
    <h1 className="text-[36px] font-semibold leading-[0.98] tracking-[-0.055em] text-ink">
      {children}
    </h1>
  );
}

function StepText({ children }: { children: ReactNode }) {
  return (
    <p className="mt-4 text-[15px] leading-relaxed text-secondary">{children}</p>
  );
}

function Welcome() {
  return (
    <>
      <SealMark className="mb-7 size-14" />
      <StepTitle>A table for the four of you.</StepTitle>
      <StepText>
        OpenMessage is a private, invitation-only place for the family. No feed,
        no strangers, no one asking for your attention.
      </StepText>
      <p className="mt-6 font-mono text-[10px] tracking-[0.1em] text-muted">
        Family Alpha · four members
      </p>
    </>
  );
}

function Install() {
  return (
    <>
      <StepTitle>Keep it close.</StepTitle>
      <StepText>
        Install OpenMessage from this browser so it opens like an app. On
        iPhone, use Safari’s Share menu and choose “Add to Home Screen”.
      </StepText>
      <div className="mt-6">
        <InstallCard allowDismiss={false} />
      </div>
      <p className="mt-4 font-mono text-[10px] leading-relaxed text-muted">
        You can continue without installing. Web push needs the installed app.
      </p>
    </>
  );
}

function Invite({
  matrixMode,
  token,
  setToken,
  username,
  setUsername,
  password,
  setPassword,
  error,
  useDemo,
}: {
  matrixMode: boolean;
  token: string;
  setToken: (value: string) => void;
  username: string;
  setUsername: (value: string) => void;
  password: string;
  setPassword: (value: string) => void;
  error: string;
  useDemo: () => void;
}) {
  return (
    <>
      <StepTitle>Your invitation.</StepTitle>
      <StepText>
        A family member issued a single-use token for you. It expires, and it
        cannot be reused once redeemed.
      </StepText>
      <label
        htmlFor="invite-token"
        className="mt-6 block font-mono text-[10px] tracking-[0.1em] text-muted"
      >
        Invitation token
      </label>
      <input
        id="invite-token"
        value={token}
        onChange={(event) => setToken(event.target.value)}
        autoCapitalize="characters"
        autoCorrect="off"
        spellCheck={false}
        placeholder="OM-XXXX-XXXX"
        aria-invalid={Boolean(error)}
        aria-describedby={error ? "invite-error" : undefined}
        className="mt-2 w-full rounded-[14px] border border-line bg-surface px-4 py-3.5 font-mono text-[14px] tracking-[0.05em] text-ink placeholder:text-muted focus:border-accent focus:outline-none"
      />
      {matrixMode ? (
        <>
          <label
            htmlFor="account-username"
            className="mt-4 block font-mono text-[10px] tracking-[0.1em] text-muted"
          >
            Username
          </label>
          <input
            id="account-username"
            value={username}
            onChange={(event) => setUsername(event.target.value)}
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            autoComplete="username"
            placeholder="mira"
            className="mt-2 w-full rounded-[14px] border border-line bg-surface px-4 py-3.5 text-[15px] text-ink placeholder:text-muted focus:border-accent focus:outline-none"
          />
          <label
            htmlFor="account-password"
            className="mt-4 block font-mono text-[10px] tracking-[0.1em] text-muted"
          >
            Passphrase
          </label>
          <input
            id="account-password"
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            autoComplete="new-password"
            placeholder="At least 10 characters"
            className="mt-2 w-full rounded-[14px] border border-line bg-surface px-4 py-3.5 text-[15px] text-ink placeholder:text-muted focus:border-accent focus:outline-none"
          />
        </>
      ) : null}
      {error ? (
        <p id="invite-error" className="mt-2 text-[12px] text-danger">
          {error}
        </p>
      ) : null}
      {!matrixMode ? (
        <button
          type="button"
          onClick={useDemo}
          className="mt-3 inline-flex min-h-10 items-center rounded-full border border-line px-3.5 text-[12px] text-secondary hover:text-ink"
        >
          Use the demo invitation
        </button>
      ) : (
        <Link
          to="/signin"
          className="mt-4 block text-center text-[12px] text-muted hover:text-ink"
        >
          Already have an account? Sign in
        </Link>
      )}
    </>
  );
}

function Profile({
  name,
  setName,
  error,
}: {
  name: string;
  setName: (value: string) => void;
  error: string;
}) {
  return (
    <>
      <StepTitle>What should we call you?</StepTitle>
      <StepText>
        This is the name the family will see beside your messages.
      </StepText>
      <label
        htmlFor="profile-name"
        className="mt-6 block font-mono text-[10px] tracking-[0.1em] text-muted"
      >
        Display name
      </label>
      <input
        id="profile-name"
        value={name}
        onChange={(event) => setName(event.target.value)}
        maxLength={40}
        autoComplete="name"
        aria-invalid={Boolean(error)}
        aria-describedby={error ? "name-error" : undefined}
        placeholder="A name they will recognize"
        className="mt-2 w-full rounded-[14px] border border-line bg-surface px-4 py-3.5 text-[15px] text-ink placeholder:text-muted focus:border-accent focus:outline-none"
      />
      {error ? (
        <p id="name-error" className="mt-2 text-[12px] text-danger">
          {error}
        </p>
      ) : null}
    </>
  );
}

function Recovery({
  matrixMode,
  recoveryKey,
  recoveryError,
  busy,
  password,
  setPassword,
  onRetry,
  copied,
  onCopy,
  saved,
  onSaved,
}: {
  matrixMode: boolean;
  recoveryKey: string;
  recoveryError: string;
  busy: boolean;
  password: string;
  setPassword: (value: string) => void;
  onRetry: () => void;
  copied: boolean;
  onCopy: () => void;
  saved: boolean;
  onSaved: (saved: boolean) => void;
}) {
  return (
    <>
      <StepTitle>One key to keep.</StepTitle>
      <StepText>
        This key restores your encrypted history on a new device. Keep it in a
        password manager or on paper. Anyone with it can read your backed-up
        history.
      </StepText>
      {recoveryKey ? (
        <div className="mt-6 rounded-[16px] border border-line bg-surface p-4">
          <div className="flex items-center gap-2 text-muted">
            <KeyRound size={15} aria-hidden="true" />
            <span className="font-mono text-[9px] tracking-[0.12em]">
              {matrixMode ? "Recovery key" : "Demo recovery key"}
            </span>
          </div>
          <p className="mt-3 break-words font-mono text-[14px] leading-relaxed tracking-[0.06em] text-ink">
            {recoveryKey}
          </p>
          <button
            type="button"
            onClick={onCopy}
            className="mt-3 inline-flex min-h-10 items-center gap-2 rounded-full bg-raised px-3.5 text-[12px] font-semibold text-ink"
          >
            {copied ? (
              <Check size={14} aria-hidden="true" />
            ) : (
              <Copy size={14} aria-hidden="true" />
            )}
            {copied ? "Copied" : "Copy key"}
          </button>
        </div>
      ) : (
        <div className="mt-6 rounded-[16px] border border-line bg-surface p-4">
          <p className="text-[13px] leading-relaxed text-secondary">
            {recoveryError ||
              "Recovery has not been created yet. Set it up before continuing so a lost device does not lose your history."}
          </p>
          {matrixMode ? (
            <input
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              autoComplete="current-password"
              placeholder="Confirm your passphrase"
              aria-label="Confirm your passphrase to set up recovery"
              className="mt-3 w-full rounded-[12px] border border-line bg-canvas px-3 py-2.5 text-[13px] text-ink placeholder:text-muted focus:border-accent focus:outline-none"
            />
          ) : null}
          <Button
            variant="secondary"
            size="sm"
            className="mt-3"
            onClick={onRetry}
            disabled={busy}
          >
            {busy ? "Setting up…" : "Set up recovery"}
          </Button>
        </div>
      )}
      <label className="mt-4 flex min-h-11 cursor-pointer items-center gap-3 text-[13px] leading-relaxed text-secondary">
        <input
          type="checkbox"
          checked={saved}
          onChange={(event) => onSaved(event.target.checked)}
          disabled={!recoveryKey}
          className="size-5 shrink-0 accent-[var(--accent-fill)]"
        />
        I have saved this key somewhere safe.
      </label>
      <p className="mt-3 flex items-start gap-2 font-mono text-[10px] leading-relaxed text-muted">
        <ShieldCheck size={14} className="mt-0.5 shrink-0" aria-hidden="true" />
        {matrixMode
          ? "The homeserver stores an encrypted backup. The administrator cannot read it."
          : "This is a synthetic key. It does not unlock a real backup."}
      </p>
    </>
  );
}

function Done({ name, matrixMode }: { name: string; matrixMode: boolean }) {
  return (
    <>
      <SealMark className="mb-7 size-14" />
      <StepTitle>You’re at the table.</StepTitle>
      <StepText>
        {name.trim() ? `${name.trim()}, the` : "The"} family table is ready.{" "}
        {matrixMode
          ? "Your account is on the homeserver. Direct messages and the family room will sync when you open the table."
          : "Nothing here is live yet — this is the simulated room where the interface, offline behavior and recovery flow are being shaped."}
      </StepText>
      <p className="mt-6 font-mono text-[10px] leading-relaxed tracking-[0.04em] text-muted">
        {matrixMode
          ? "Next: verify this device from another family device."
          : "Next: Matrix identity, encrypted sync and web push validation on real devices."}
      </p>
    </>
  );
}

function PrimaryButton({
  children,
  onClick,
  disabled,
}: {
  children: ReactNode;
  onClick: () => void;
  disabled?: boolean;
}) {
  return (
    <Button
      size="lg"
      onClick={onClick}
      disabled={disabled}
      className="w-full active:scale-[0.99]"
    >
      {children}
    </Button>
  );
}
