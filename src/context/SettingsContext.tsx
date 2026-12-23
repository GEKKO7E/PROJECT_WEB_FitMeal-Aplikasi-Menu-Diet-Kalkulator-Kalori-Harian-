import * as Haptics from "expo-haptics";
import * as SecureStore from "expo-secure-store";
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { Platform } from "react-native";

const STORAGE_KEYS = {
  darkMode: "fitmeal_dark_mode",
  hapticsEnabled: "fitmeal_haptics_enabled",
  notificationsEnabled: "fitmeal_notifications_enabled",
  onboardingDone: "fitmeal_onboarding_done",
} as const;

export interface ThemeColors {
  background: string;
  surface: string;
  surfaceMuted: string;
  border: string;
  text: string;
  textMuted: string;
  accent: string;
  accentSoft: string;
  accentBorder: string;
  primary: string;
  primaryText: string;
  danger: string;
  dangerSoft: string;
  dangerBorder: string;
  success: string;
  successSoft: string;
}

const lightColors: ThemeColors = {
  background: "#fcfbf8",
  surface: "#ffffff",
  surfaceMuted: "#f5f3ee",
  border: "#eeece5",
  text: "#0e2d1f",
  textMuted: "#69736c",
  accent: "#c27803",
  accentSoft: "#fdf6ec",
  accentBorder: "#fae1cc",
  primary: "#0e2d1f",
  primaryText: "#ffffff",
  danger: "#c0392b",
  dangerSoft: "#fce8e6",
  dangerBorder: "#f5c2be",
  success: "#15803d",
  successSoft: "#dcfce7",
};

const darkColors: ThemeColors = {
  background: "#0f1412",
  surface: "#18201d",
  surfaceMuted: "#222c28",
  border: "#2c3833",
  text: "#f1f5f3",
  textMuted: "#9aa8a1",
  accent: "#f0a93a",
  accentSoft: "#2b2416",
  accentBorder: "#4a3b1f",
  primary: "#2e7d57",
  primaryText: "#ffffff",
  danger: "#f28b82",
  dangerSoft: "#2d1a19",
  dangerBorder: "#592d2a",
  success: "#6ee7a0",
  successSoft: "#162d20",
};

export type HapticKind = "selection" | "light" | "medium" | "success" | "warning" | "error";

interface SettingsContextType {
  darkMode: boolean;
  hapticsEnabled: boolean;
  notificationsEnabled: boolean;
  hasSeenOnboarding: boolean;
  onboardingLoaded: boolean;
  colors: ThemeColors;
  setDarkMode: (value: boolean) => void;
  setHapticsEnabled: (value: boolean) => void;
  setNotificationsEnabled: (value: boolean) => void;
  completeOnboarding: () => void;
  triggerHaptic: (kind?: HapticKind) => Promise<void>;
}

const SettingsContext = createContext<SettingsContextType>({
  darkMode: false,
  hapticsEnabled: true,
  notificationsEnabled: true,
  hasSeenOnboarding: false,
  onboardingLoaded: false,
  colors: lightColors,
  setDarkMode: () => {},
  setHapticsEnabled: () => {},
  setNotificationsEnabled: () => {},
  completeOnboarding: () => {},
  triggerHaptic: async () => {},
});

async function readSetting(key: string): Promise<string | null> {
  try {
    if (Platform.OS === "web") {
      return typeof window !== "undefined" ? window.localStorage.getItem(key) : null;
    }
    return await SecureStore.getItemAsync(key);
  } catch {
    return null;
  }
}

async function writeSetting(key: string, value: boolean): Promise<void> {
  try {
    const serialized = value ? "true" : "false";
    if (Platform.OS === "web") {
      if (typeof window !== "undefined") {
        window.localStorage.setItem(key, serialized);
      }
      return;
    }
    await SecureStore.setItemAsync(key, serialized);
  } catch {
    // Abaikan jika storage tidak tersedia
  }
}

export const SettingsProvider = ({ children }: { children: React.ReactNode }) => {
  const [darkMode, setDarkModeState] = useState<boolean>(false);
  const [hapticsEnabled, setHapticsEnabledState] = useState<boolean>(true);
  const [notificationsEnabled, setNotificationsEnabledState] = useState<boolean>(true);
  const [hasSeenOnboarding, setHasSeenOnboarding] = useState<boolean>(false);
  const [onboardingLoaded, setOnboardingLoaded] = useState<boolean>(false);

  useEffect(() => {
    let mounted = true;
    Promise.all([
      readSetting(STORAGE_KEYS.darkMode),
      readSetting(STORAGE_KEYS.hapticsEnabled),
      readSetting(STORAGE_KEYS.notificationsEnabled),
      readSetting(STORAGE_KEYS.onboardingDone),
    ]).then(([savedDark, savedHaptics, savedNotif, savedOnboarding]) => {
      if (!mounted) return;
      if (savedDark !== null) setDarkModeState(savedDark === "true");
      if (savedHaptics !== null) setHapticsEnabledState(savedHaptics === "true");
      if (savedNotif !== null) setNotificationsEnabledState(savedNotif === "true");
      setHasSeenOnboarding(savedOnboarding === "true");
      setOnboardingLoaded(true);
    });

    return () => {
      mounted = false;
    };
  }, []);

  const setDarkMode = useCallback((value: boolean) => {
    setDarkModeState(value);
    void writeSetting(STORAGE_KEYS.darkMode, value);
  }, []);

  const setHapticsEnabled = useCallback((value: boolean) => {
    setHapticsEnabledState(value);
    void writeSetting(STORAGE_KEYS.hapticsEnabled, value);
  }, []);

  const setNotificationsEnabled = useCallback((value: boolean) => {
    setNotificationsEnabledState(value);
    void writeSetting(STORAGE_KEYS.notificationsEnabled, value);
  }, []);

  const completeOnboarding = useCallback(() => {
    setHasSeenOnboarding(true);
    void writeSetting(STORAGE_KEYS.onboardingDone, true);
  }, []);

  const triggerHaptic = useCallback(
    async (kind: HapticKind = "selection") => {
      if (!hapticsEnabled || Platform.OS === "web") return;
      try {
        switch (kind) {
          case "light":
            await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            break;
          case "medium":
            await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
            break;
          case "success":
            await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
            break;
          case "warning":
            await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
            break;
          case "error":
            await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
            break;
          case "selection":
          default:
            await Haptics.selectionAsync();
            break;
        }
      } catch {
        // Abaikan jika perangkat tidak mendukung haptics
      }
    },
    [hapticsEnabled]
  );

  const colors = useMemo(
    () => (darkMode ? darkColors : lightColors),
    [darkMode]
  );

  const value = useMemo(
    () => ({
      darkMode,
      hapticsEnabled,
      notificationsEnabled,
      hasSeenOnboarding,
      onboardingLoaded,
      colors,
      setDarkMode,
      setHapticsEnabled,
      setNotificationsEnabled,
      completeOnboarding,
      triggerHaptic,
    }),
    [
      darkMode,
      hapticsEnabled,
      notificationsEnabled,
      hasSeenOnboarding,
      onboardingLoaded,
      colors,
      setDarkMode,
      setHapticsEnabled,
      setNotificationsEnabled,
      completeOnboarding,
      triggerHaptic,
    ]
  );

  return (
    <SettingsContext.Provider value={value}>
      {children}
    </SettingsContext.Provider>
  );
};

export const useSettings = () => useContext(SettingsContext);
