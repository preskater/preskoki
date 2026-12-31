export const locales = ["en", "fr"] as const;

export type Locale = (typeof locales)[number];

export const defaultLocale: Locale = "en";

export const intlLocale: Record<Locale, string> = {
  en: "en-US",
  fr: "fr-FR",
};

export const localeLabels: Record<Locale, string> = {
  en: "English",
  fr: "Français",
};

export type Messages = typeof import("./messages/en.json");

export function isLocale(value: string): value is Locale {
  return (locales as readonly string[]).includes(value);
}
