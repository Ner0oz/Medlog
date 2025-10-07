// app/i18n.ts
import * as Localization from "expo-localization";
import { I18n } from "i18n-js";

const translations = {
  en: {
    welcome_name: "Welcome {{name}} 👋",
    todays_reminders: "Today’s reminders:",
    taken: "Taken",
    my_account: "My Account",
    my_son: "My Son",
    my_daughter: "My Daughter",
    grandfather: "Grandfather",
    uncle: "Uncle",
    switch_to_ar: "العربية",
    switch_to_en: "English",
  },
  ar: {
    welcome_name: "مرحبًا {{name}} 👋",
    todays_reminders: "تنبيهات اليوم:",
    taken: "تم الأخذ",
    my_account: "حسابي",
    my_son: "ابني",
    my_daughter: "ابنتي",
    grandfather: "جدي",
    uncle: "عمي",
    switch_to_ar: "العربية",
    switch_to_en: "English",
  },
};

// Create an instance (v4 typings require this)
export const i18n = new I18n(translations);
// Enable fallback to other locales if key missing
i18n.enableFallback = true;

export const getInitialLang = (): "en" | "ar" => {
  const code = Localization.getLocales()[0]?.languageCode;
  return code === "ar" ? "ar" : "en";
};

export const setLocale = (locale: "en" | "ar") => {
  i18n.locale = locale;
};

export const t = (key: string, options?: Record<string, any>) => i18n.t(key, options);
