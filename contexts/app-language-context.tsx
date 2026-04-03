import i18n from "@/lib/i18n";
import type { AppLanguage } from "@/types/app-language";
import * as SecureStore from "expo-secure-store";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

const STORAGE_KEY = "lets_app_language";

type AppLanguageContextValue = {
  language: AppLanguage;
  setLanguage: (lang: AppLanguage) => void;
};

const AppLanguageContext = createContext<AppLanguageContextValue | null>(null);

function appLanguageToI18n(lang: AppLanguage): "ja" | "vi" | "en" | "zh" {
  switch (lang) {
    case "VI":
      return "vi";
    case "EN":
      return "en";
    case "ZH":
      return "zh";
    default:
      return "ja";
  }
}

function i18nToAppLanguage(code: string): AppLanguage {
  const base = code.split("-")[0] ?? code;
  if (base === "vi") return "VI";
  if (base === "en") return "EN";
  if (base === "zh" || base === "ch") return "ZH";
  return "JP";
}

export function AppLanguageProvider({ children }: { children: ReactNode }) {
  const [language, setLanguageState] = useState<AppLanguage>(() =>
    i18nToAppLanguage(i18n.language),
  );

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const stored = await SecureStore.getItemAsync(STORAGE_KEY);
        if (cancelled) return;
        const normalized = stored === "ch" ? "zh" : stored;
        if (
          normalized === "vi" ||
          normalized === "ja" ||
          normalized === "en" ||
          normalized === "zh"
        ) {
          await i18n.changeLanguage(normalized);
          setLanguageState(i18nToAppLanguage(normalized));
          if (stored === "ch") {
            await SecureStore.setItemAsync(STORAGE_KEY, "zh");
          }
        }
      } catch {
        /* keep default */
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const setLanguage = useCallback(async (lang: AppLanguage) => {
    const code = appLanguageToI18n(lang);
    await i18n.changeLanguage(code);
    setLanguageState(lang);
    try {
      await SecureStore.setItemAsync(STORAGE_KEY, code);
    } catch {
      /* ignore persist errors */
    }
  }, []);

  const value = useMemo(
    () => ({ language, setLanguage }),
    [language, setLanguage],
  );

  return (
    <AppLanguageContext.Provider value={value}>
      {children}
    </AppLanguageContext.Provider>
  );
}

export function useAppLanguage(): AppLanguageContextValue {
  const ctx = useContext(AppLanguageContext);
  if (!ctx) {
    throw new Error("useAppLanguage must be used within AppLanguageProvider");
  }
  return ctx;
}
