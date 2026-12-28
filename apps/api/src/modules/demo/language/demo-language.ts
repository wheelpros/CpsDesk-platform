import { FALLBACK_LOCALE, localeOfTag, type Locale } from "@cpsdesk/contracts";
import { demoTextIn } from "@cpsdesk/db";

/** The visitor's reading language from Accept-Language; English for one the portal doesn't speak. */
export function demoLanguageOf(acceptLanguage: string | undefined): Locale | null {
  const tag = acceptLanguage?.split(",")[0]?.split(";")[0]?.trim();
  if (!tag) return null;
  return localeOfTag(tag) ?? FALLBACK_LOCALE;
}

const isPlainObject = (value: unknown): value is Record<string, unknown> => {
  if (typeof value !== "object" || value === null) return false;
  const prototype = Object.getPrototypeOf(value);
  return prototype === Object.prototype || prototype === null;
};

/** A reply with every seeded sample value in the given language. Keys, dates and files stay as they are. */
export function inDemoLanguage(value: unknown, language: Locale): unknown {
  if (typeof value === "string") return demoTextIn(value, language);
  if (Array.isArray(value)) return value.map((item) => inDemoLanguage(item, language));
  if (!isPlainObject(value)) return value;
  return Object.fromEntries(
    Object.entries(value).map(([key, item]) => [key, inDemoLanguage(item, language)]),
  );
}
