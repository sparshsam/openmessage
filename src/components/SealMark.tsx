import { cn } from "../core/utils/cn";

export function SealMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 64 64"
      role="img"
      aria-label="OpenMessage seal"
      className={cn("size-10", className)}
    >
      <circle cx="32" cy="32" r="30" fill="var(--accent-fill)" />
      <path
        d="M18 24h28v18H18z"
        fill="none"
        stroke="var(--accent-ink)"
        strokeWidth="3.2"
        strokeLinejoin="round"
      />
      <path
        d="M19 25l13 11 13-11"
        fill="none"
        stroke="var(--accent-ink)"
        strokeWidth="3.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
