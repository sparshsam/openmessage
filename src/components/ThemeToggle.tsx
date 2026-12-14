import { Monitor, Moon, Sun } from "lucide-react";
import { useApp } from "../core/settings/AppProvider";
import { nextThemePreference } from "../core/settings/types";

export function ThemeToggle() {
  const { theme, setTheme } = useApp();
  const Icon = theme === "system" ? Monitor : theme === "dark" ? Moon : Sun;
  const label =
    theme === "system"
      ? "Theme: follow device. Change theme."
      : theme === "dark"
        ? "Theme: dark. Change theme."
        : "Theme: light. Change theme.";

  return (
    <button
      type="button"
      onClick={() => setTheme(nextThemePreference(theme))}
      aria-label={label}
      title={label}
      className="grid size-11 place-items-center rounded-full text-secondary transition-colors hover:bg-raised hover:text-ink"
    >
      <Icon size={18} strokeWidth={1.8} aria-hidden="true" />
    </button>
  );
}
