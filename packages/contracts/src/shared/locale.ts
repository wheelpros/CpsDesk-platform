import { z } from "zod";

/** Every language the portal speaks. English is the fallback for anything missing. */
export const LOCALES = ["en", "ar", "fr", "de", "es", "it"] as const;

export const localeSchema = z.enum(LOCALES);
export type Locale = z.infer<typeof localeSchema>;

export const FALLBACK_LOCALE: Locale = "en";

export const isLocale = (value: unknown): value is Locale => localeSchema.safeParse(value).success;

/** The portal language for a BCP 47 tag such as "fr-CA", matched on its primary subtag. */
export function localeOfTag(tag: string): Locale | null {
  const primary = tag.toLowerCase().split("-")[0];
  return isLocale(primary) ? primary : null;
}

export const textDirectionOf = (locale: Locale): "rtl" | "ltr" => (locale === "ar" ? "rtl" : "ltr");

/**
 * The Intl tag for dates, numbers and lists in each language. Arabic keeps
 * Western digits, as the original portal did; English reads the British way.
 */
export const INTL_LOCALES: Record<Locale, string> = {
  en: "en-GB",
  ar: "ar-EG-u-nu-latn",
  fr: "fr-FR",
  de: "de-DE",
  es: "es-ES",
  it: "it-IT",
};
