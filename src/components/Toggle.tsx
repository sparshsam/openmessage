import { cn } from "../core/utils/cn";

export function Toggle({
  checked,
  onChange,
  label,
  description,
  disabled,
}: {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: string;
  description?: string;
  disabled?: boolean;
}) {
  return (
    <label className="flex min-h-[56px] cursor-pointer items-center justify-between gap-6 py-3">
      <span className="min-w-0">
        <span className="block text-[15px] font-medium text-ink">{label}</span>
        {description ? (
          <span className="mt-0.5 block text-[13px] leading-relaxed text-secondary">
            {description}
          </span>
        ) : null}
      </span>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        disabled={disabled}
        onClick={() => onChange(!checked)}
        className={cn(
          "relative h-7 w-12 shrink-0 rounded-full border transition-colors",
          checked
            ? "border-accent-fill bg-accent-fill"
            : "border-line bg-raised",
          disabled && "cursor-not-allowed opacity-40",
        )}
      >
        <span
          className={cn(
            "absolute top-1/2 size-5 -translate-y-1/2 rounded-full transition-all",
            checked
              ? "left-[25px] bg-accent-ink"
              : "left-[3px] bg-secondary",
          )}
        />
      </button>
    </label>
  );
}
