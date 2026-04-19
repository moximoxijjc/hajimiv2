export const locales = ["zh", "en", "ar", "he", "fa"] as const;
export type Locale = (typeof locales)[number];

export const defaultLocale: Locale = "zh";

export const localeNames: Record<Locale, string> = {
  zh: "中文",
  en: "English",
  ar: "العربية",
  he: "עברית",
  fa: "فارسی",
};

export const rtlLocales: Locale[] = ["ar", "he", "fa"];

export function isRTL(locale: Locale): boolean {
  return rtlLocales.includes(locale);
}

export function getDirection(locale: Locale): "ltr" | "rtl" {
  return isRTL(locale) ? "rtl" : "ltr";
}
