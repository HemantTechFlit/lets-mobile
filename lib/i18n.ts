import en from "@/app/i18n/en.json";
import ja from "@/app/i18n/ja.json";
import vi from "@/app/i18n/vi.json";
import zh from "@/app/i18n/zh.json";
import i18n from "i18next";
import { initReactI18next } from "react-i18next";

void i18n.use(initReactI18next).init({
  resources: {
    ja: { translation: ja },
    vi: { translation: vi },
    en: { translation: en },
    zh: { translation: zh },
  },
  lng: "ja",
  fallbackLng: "ja",
  interpolation: { escapeValue: false },
  compatibilityJSON: "v4",
});

export default i18n;
