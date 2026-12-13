/* eslint-disable react-refresh/only-export-components */
import type { ButtonHTMLAttributes } from "react";
import { cn } from "../core/utils/cn";

export type ButtonVariant = "primary" | "secondary" | "ghost" | "danger";
export type ButtonSize = "sm" | "md" | "lg" | "icon";

const base =
  "inline-flex items-center justify-center gap-2 rounded-full font-semibold transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-focus focus-visible:ring-offset-2 focus-visible:ring-offset-canvas disabled:cursor-not-allowed disabled:opacity-40";

const variants: Record<ButtonVariant, string> = {
  primary:
    "bg-accent-fill text-white hover:bg-accent-fill-hover focus-visible:bg-accent-fill-hover active:bg-accent-fill-active",
  secondary:
    "bg-raised text-ink hover:bg-surface active:bg-surface",
  ghost:
    "text-secondary hover:bg-raised hover:text-ink active:bg-raised",
  danger:
    "bg-danger/10 text-danger hover:bg-danger/15 active:bg-danger/20",
};

const sizes: Record<ButtonSize, string> = {
  sm: "min-h-10 px-3.5 text-[12px]",
  md: "min-h-11 px-4 text-[13px]",
  lg: "min-h-12 px-6 py-3 text-[14px]",
  icon: "size-11 p-0",
};

export function buttonStyles(
  variant: ButtonVariant = "primary",
  size: ButtonSize = "md",
  className?: string,
): string {
  return cn(base, variants[variant], sizes[size], className);
}

export function Button({
  variant = "primary",
  size = "md",
  className,
  type = "button",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant;
  size?: ButtonSize;
}) {
  return (
    <button
      type={type}
      className={buttonStyles(variant, size, className)}
      {...props}
    />
  );
}
