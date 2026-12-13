import { Check, ChevronLeft, Copy, KeyRound, ShieldCheck } from "lucide-react";
import { useMemo, useState, type ReactNode } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { SealMark } from "../../components/SealMark";
import { SimulatedBadge } from "../../components/Badges";
import { useApp } from "../../core/settings/AppProvider";
import { validateInviteToken } from "../../core/identity/invite";
import { generateRecoveryKey } from "../../core/utils/format";
import { InstallCard } from "../install/InstallCard";

const DEMO_TOKEN = "OM-DEMO-2026";

export function Onboarding() {
  const { onboarded, completeOnboarding } = useApp();
  const navigate = useNavigate();
  const [step, setStep] = useState(0);
  const [token, setToken] = useState("");
  const [tokenError, setTokenError] = useState("");
  const [name, setName] = useState("");
  const [nameError, setNameError] = useState("");
  const [savedKey, setSavedKey] = useState(false);
  const [copied, setCopied] = useState(false);
  const recoveryKey = useMemo(() => generateRecoveryKey(), []);

  if (onboarded) {
    return <Navigate to="/chats" replace />;
  }

  function next() {
    if (step === 2) {
      const validation = validateInviteToken(token);
      if (!validation.valid) {
        setTokenError(validation.error ?? "Check the token and try again.");
        return;
      }
      setTokenError("");
    }
    if (step === 3 && !name.trim()) {
      setNameError("Add the name your family will recognize.");
      return;
    }
    if (step === 3) setNameError("");
    setStep((value) => Math.min(value + 1, 5));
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
    <div className="flex min-h-dvh flex-col bg-canvas px-6 pb-8 pt-8 sm:px-8">
      <div className="mx-auto flex w-full max-w-md items-center justify-between">
        <span className="flex items-baseline gap-1.5">
          <span className="text-[15px] font-black tracking-[-0.05em] text-ink">
            OPEN
          </span>
          <span className="text-[15px] font-light tracking-[-0.02em] text-secondary">
            Message
          </span>
        </span>
        <SimulatedBadge />
      </div>

      <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center py-10">
        <div className="mb-8 flex items-center justify-between">
          <span className="font-mono text-[10px] tracking-[0.14em] text-muted">
            0{step + 1} / 06
          </span>
          {step > 0 && step < 5 ? (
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
              token={token}
              setToken={(value) => {
                setToken(value);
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
              recoveryKey={recoveryKey}
              copied={copied}
              onCopy={copyKey}
              saved={savedKey}
              onSaved={setSavedKey}
            />
          ) : null}
          {step === 5 ? <Done name={name} /> : null}
        </div>
      </div>

      <div className="mx-auto w-full max-w-md">
        {step === 0 ? (
          <PrimaryButton onClick={next}>Begin</PrimaryButton>
        ) : null}
        {step === 1 ? (
          <PrimaryButton onClick={next}>Continue</PrimaryButton>
        ) : null}
        {step === 2 ? (
          <PrimaryButton onClick={next}>Check invitation</PrimaryButton>
        ) : null}
        {step === 3 ? (
          <PrimaryButton onClick={next}>Continue</PrimaryButton>
        ) : null}
        {step === 4 ? (
          <PrimaryButton onClick={next} disabled={!savedKey}>
            Continue
          </PrimaryButton>
        ) : null}
        {step === 5 ? (
          <PrimaryButton onClick={finish}>Open the table</PrimaryButton>
        ) : null}
        <p className="mt-4 text-center font-mono text-[9px] leading-relaxed tracking-[0.04em] text-muted">
          Synthetic setup. No account is created and no messages are encrypted.
        </p>
      </div>
    </div>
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
  token,
  setToken,
  error,
  useDemo,
}: {
  token: string;
  setToken: (value: string) => void;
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
      {error ? (
        <p id="invite-error" className="mt-2 text-[12px] text-danger">
          {error}
        </p>
      ) : null}
      <button
        type="button"
        onClick={useDemo}
        className="mt-3 inline-flex min-h-10 items-center rounded-full border border-line px-3.5 text-[12px] text-secondary hover:text-ink"
      >
        Use the demo invitation
      </button>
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
        This is the name the family will see beside your messages. It stays on
        your device in this demo.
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
  recoveryKey,
  copied,
  onCopy,
  saved,
  onSaved,
}: {
  recoveryKey: string;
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
      <div className="mt-6 rounded-[16px] border border-line bg-surface p-4">
        <div className="flex items-center gap-2 text-muted">
          <KeyRound size={15} aria-hidden="true" />
          <span className="font-mono text-[9px] tracking-[0.12em]">
            Demo recovery key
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
      <label className="mt-4 flex min-h-11 cursor-pointer items-center gap-3 text-[13px] leading-relaxed text-secondary">
        <input
          type="checkbox"
          checked={saved}
          onChange={(event) => onSaved(event.target.checked)}
          className="size-5 shrink-0 accent-[var(--accent-fill)]"
        />
        I have saved this key somewhere safe.
      </label>
      <p className="mt-3 flex items-start gap-2 font-mono text-[10px] leading-relaxed text-muted">
        <ShieldCheck size={14} className="mt-0.5 shrink-0" aria-hidden="true" />
        This is a synthetic key. It does not unlock a real backup.
      </p>
    </>
  );
}

function Done({ name }: { name: string }) {
  return (
    <>
      <SealMark className="mb-7 size-14" />
      <StepTitle>You’re at the table.</StepTitle>
      <StepText>
        {name.trim() ? `${name.trim()}, the` : "The"} family table is ready.
        Nothing here is live yet — this is the simulated room where the
        interface, offline behavior and recovery flow are being shaped.
      </StepText>
      <p className="mt-6 font-mono text-[10px] leading-relaxed tracking-[0.04em] text-muted">
        Next: Matrix identity, encrypted sync and web push validation on real
        devices.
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
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className="min-h-12 w-full rounded-full bg-accent-fill px-6 py-3 text-[14px] font-semibold text-accent-ink transition-transform active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-40"
    >
      {children}
    </button>
  );
}
