export type ThemePreference = "system" | "dark" | "light";

export interface AppSettings {
  notifications: boolean;
  readReceipts: boolean;
  typingIndicators: boolean;
  haptics: boolean;
  autoDownloadMedia: "wifi" | "always" | "never";
}

export const defaultSettings: AppSettings = {
  notifications: false,
  readReceipts: true,
  typingIndicators: true,
  haptics: true,
  autoDownloadMedia: "wifi",
};

export function resolveTheme(
  preference: ThemePreference,
  systemTheme: "dark" | "light",
): "dark" | "light" {
  return preference === "system" ? systemTheme : preference;
}

export function nextThemePreference(theme: ThemePreference): ThemePreference {
  if (theme === "system") return "dark";
  if (theme === "dark") return "light";
  return "system";
}
