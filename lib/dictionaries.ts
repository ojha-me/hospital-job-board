import type { Locale } from "@/i18n-config";
import type { Dictionary } from "@/dictionaries/en";

const dictionaries: Record<Locale, () => Promise<Dictionary>> = {
  en: async () => (await import("@/dictionaries/en")).en,
  ne: async () => (await import("@/dictionaries/ne")).ne,
};

export async function getDictionary(locale: Locale): Promise<Dictionary> {
  return dictionaries[locale]();
}
