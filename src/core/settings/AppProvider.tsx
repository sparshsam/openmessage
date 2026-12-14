/* eslint-disable react-refresh/only-export-components */
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { createMessagingAdapter } from "../messaging/simulatedAdapter";
import type { MessagingPort, MessagingSnapshot, Profile } from "../messaging/types";
import { resolveTheme, type AppSettings, type ThemePreference, defaultSettings } from "./types";
import { useLocalStorage } from "./useLocalStorage";

const STORAGE_KEYS = {
  onboarded: "openmessage.onboarded",
  profile: "openmessage.profile",
  theme: "openmessage.theme",
  settings: "openmessage.settings",
} as const;

const defaultProfile: Profile = { id: "you", name: "You" };

interface AppContextValue {
  profile: Profile;
  setProfileName: (name: string) => void;
  onboarded: boolean;
  completeOnboarding: (name: string) => void;
  resetDemo: () => Promise<void>;
  signOut: () => Promise<void>;
  theme: ThemePreference;
  resolvedTheme: "dark" | "light";
  setTheme: (theme: ThemePreference) => void;
  settings: AppSettings;
  updateSettings: (patch: Partial<AppSettings>) => void;
  adapter: MessagingPort;
  snapshot: MessagingSnapshot;
}

const AppContext = createContext<AppContextValue | null>(null);

function systemTheme(): "dark" | "light" {
  return window.matchMedia("(prefers-color-scheme: light)").matches
    ? "light"
    : "dark";
}

export function AppProvider({ children }: { children: ReactNode }) {
  const [adapter] = useState<MessagingPort>(() => createMessagingAdapter());
  const snapshot = useSyncExternalStore(
    adapter.subscribe,
    adapter.getSnapshot,
    adapter.getSnapshot,
  );

  const [profile, setProfile] = useLocalStorage<Profile>(
    STORAGE_KEYS.profile,
    defaultProfile,
  );
  const [onboarded, setOnboarded] = useLocalStorage<boolean>(
    STORAGE_KEYS.onboarded,
    false,
  );
  const [theme, setTheme] = useLocalStorage<ThemePreference>(
    STORAGE_KEYS.theme,
    "system",
  );
  const [settings, setSettings] = useLocalStorage<AppSettings>(
    STORAGE_KEYS.settings,
    defaultSettings,
  );
  const [currentSystemTheme, setCurrentSystemTheme] = useState(systemTheme);

  useEffect(() => {
    const media = window.matchMedia("(prefers-color-scheme: light)");
    const onChange = () => setCurrentSystemTheme(systemTheme());
    media.addEventListener("change", onChange);
    return () => media.removeEventListener("change", onChange);
  }, []);

  const resolvedTheme = resolveTheme(theme, currentSystemTheme);

  useEffect(() => {
    document.documentElement.dataset.theme = resolvedTheme;
    document.documentElement.style.colorScheme = resolvedTheme;
  }, [resolvedTheme]);

  useEffect(() => {
    void adapter.init?.();
  }, [adapter]);

  useEffect(() => {
    if (snapshot.connection !== "online" || !adapter.getDisplayName) return;
    void adapter.getDisplayName().then((name) => {
      if (name && !name.startsWith("@")) {
        setProfile({ id: "you", name });
      }
    });
  }, [adapter, setProfile, snapshot.connection]);

  const completeOnboarding = useCallback(
    (name: string) => {
      const trimmed = name.trim() || "You";
      setProfile({ id: "you", name: trimmed });
      setOnboarded(true);
    },
    [setOnboarded, setProfile],
  );

  const setProfileName = useCallback(
    (name: string) => {
      const next = name.trim() || "You";
      setProfile({ id: "you", name: next });
      void adapter.setDisplayName?.(next);
    },
    [adapter, setProfile],
  );

  useEffect(() => {
    adapter.configurePreferences?.({
      readReceipts: settings.readReceipts,
      typingIndicators: settings.typingIndicators,
    });
  }, [adapter, settings.readReceipts, settings.typingIndicators]);

  const updateSettings = useCallback(
    (patch: Partial<AppSettings>) => {
      setSettings((previous) => ({ ...previous, ...patch }));
    },
    [setSettings],
  );

  const resetDemo = useCallback(async () => {
    await adapter.resetLocalData?.();
    for (const key of Object.values(STORAGE_KEYS)) {
      window.localStorage.removeItem(key);
    }
    window.location.assign("/onboarding");
  }, [adapter]);

  const signOut = useCallback(async () => {
    await adapter.resetLocalData?.();
    for (const key of Object.values(STORAGE_KEYS)) {
      window.localStorage.removeItem(key);
    }
    window.location.assign("/onboarding");
  }, [adapter]);

  const value = useMemo<AppContextValue>(
    () => ({
      profile,
      setProfileName,
      onboarded,
      completeOnboarding,
      resetDemo,
      signOut,
      theme,
      resolvedTheme,
      setTheme,
      settings,
      updateSettings,
      adapter,
      snapshot,
    }),
    [
      profile,
      setProfileName,
      onboarded,
      completeOnboarding,
      resetDemo,
      signOut,
      theme,
      resolvedTheme,
      setTheme,
      settings,
      updateSettings,
      adapter,
      snapshot,
    ],
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp(): AppContextValue {
  const value = useContext(AppContext);
  if (!value) {
    throw new Error("useApp must be used within AppProvider");
  }
  return value;
}
