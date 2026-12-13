import { Mic, Send } from "lucide-react";
import { cn } from "../core/utils/cn";

export function SealButton({
  mode,
  disabled,
  onClick,
  label,
}: {
  mode: "send" | "voice";
  disabled?: boolean;
  onClick: () => void;
  label?: string;
}) {
  const Icon = mode === "send" ? Send : Mic;

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={label ?? (mode === "send" ? "Send message" : "Record voice message")}
      className={cn(
        "grid size-12 shrink-0 place-items-center rounded-full bg-accent-fill text-accent-ink",
        "transition-transform duration-100 active:scale-95",
        "ring-1 ring-accent/40 ring-offset-2 ring-offset-canvas",
        "disabled:cursor-not-allowed disabled:opacity-40",
      )}
    >
      <Icon size={20} strokeWidth={2.2} aria-hidden="true" />
    </button>
  );
}
