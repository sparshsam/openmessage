import { cn } from "../core/utils/cn";
import { useApp } from "../core/settings/AppProvider";
import type { ConnectionState } from "../core/messaging/types";

export function SimulatedBadge({ className }: { className?: string }) {
  return (
    <span
      title="Synthetic data. Nothing is encrypted or sent."
      className={cn(
        "inline-flex items-center rounded-full border border-line px-2.5 py-1 font-mono text-[9px] font-medium uppercase tracking-[0.14em] text-secondary",
        className,
      )}
    >
      Simulated
    </span>
  );
}

export function ConnectionDot({
  connection,
  className,
}: {
  connection: ConnectionState;
  className?: string;
}) {
  const online = connection === "online";
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 font-mono text-[10px] tracking-wide text-muted",
        className,
      )}
    >
      <span
        className={cn(
          "size-1.5 rounded-full",
          online ? "bg-accent" : "bg-muted",
        )}
      />
      {online ? "Online" : "Offline"}
    </span>
  );
}

export function ModeBadge({ className }: { className?: string }) {
  const { snapshot } = useApp();
  if (snapshot.simulated) return <SimulatedBadge className={className} />;
  return (
    <span
      title="Connected to the private homeserver."
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border border-accent/30 bg-accent-wash px-2.5 py-1 font-mono text-[9px] font-medium uppercase tracking-[0.14em] text-accent",
        className,
      )}
    >
      <span className="size-1 rounded-full bg-accent" />
      Live
    </span>
  );
}
