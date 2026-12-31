import "server-only";
import en from "./messages/en.json";
import frJson from "./messages/fr.json";
import type { Locale, Messages } from "./config";

const fr: Messages = frJson;

const dictionaries = {
  en: async () => en,
  fr: async () => fr,
} satisfies Record<Locale, () => Promise<Messages>>;

export async function getDictionary(locale: Locale): Promise<Messages> {
  return dictionaries[locale]();
}
