import { FALLBACK_LOCALE, localeOfTag, type Locale } from "@cpsdesk/contracts";
import { demoTextIn, isSampleText } from "@cpsdesk/db";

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

/**
 * A sample contract, or template, is stored in the sample's own language. Read
 * in another one it says so, as that sets its printed headings and direction.
 * One a visitor named themselves stays in the language they chose.
 */
const isSampleContract = (value: Record<string, unknown>) =>
  "text" in value &&
  "language" in value &&
  [value.title, value.name].some((name) => typeof name === "string" && isSampleText(name));

/** A reply with every seeded sample value in the given language. Keys, dates and files stay as they are. */
export function inDemoLanguage(value: unknown, language: Locale): unknown {
  if (typeof value === "string") return demoTextIn(value, language);
  if (Array.isArray(value)) return value.map((item) => inDemoLanguage(item, language));
  if (!isPlainObject(value)) return value;
  const translated = Object.fromEntries(
    Object.entries(value).map(([key, item]) => [key, inDemoLanguage(item, language)]),
  );
  return isSampleContract(value) ? { ...translated, language } : translated;
}
