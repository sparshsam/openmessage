import { Mic, Send, Square } from "lucide-react";
import { Button } from "./Button";

export function SealButton({
  mode,
  disabled,
  onClick,
  label,
}: {
  mode: "send" | "voice" | "stop";
  disabled?: boolean;
  onClick: () => void;
  label?: string;
}) {
  const Icon = mode === "send" ? Send : mode === "stop" ? Square : Mic;

  return (
    <Button
      size="icon"
      onClick={onClick}
      disabled={disabled}
      aria-label={
        label ??
        (mode === "send"
          ? "Send message"
          : mode === "stop"
            ? "Stop recording and send"
            : "Record voice message")
      }
      className="size-12 shrink-0 active:scale-95"
    >
      <Icon size={20} strokeWidth={2.2} aria-hidden="true" />
    </Button>
  );
}
