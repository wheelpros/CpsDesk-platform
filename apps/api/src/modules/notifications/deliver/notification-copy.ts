import { INTL_LOCALES, type Locale, type NotificationType } from "@cpsdesk/contracts";
import { iso, SENTENCES, type Params } from "./sentences";

/** A contract's last day, or a meeting's time in its own time zone, in the reader's language. */
function whenOf(params: Params, locale: Locale): string {
  if (typeof params.endsOn === "string") return iso(dayIn(params.endsOn, locale));
  if (typeof params.startsAt !== "string") return "";
  const format = new Intl.DateTimeFormat(INTL_LOCALES[locale], {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: String(params.timeZone || "UTC"),
  });
  return iso(format.format(new Date(params.startsAt)));
}

const dayIn = (day: string, locale: Locale) =>
  new Intl.DateTimeFormat(INTL_LOCALES[locale], { dateStyle: "medium", timeZone: "UTC" }).format(
    new Date(`${day}T00:00:00Z`),
  );

/** The one line a push shows for a notice. */
export function notificationSentence(type: NotificationType, params: Params, locale: Locale) {
  const sentences = SENTENCES[locale];
  // The type comes from a stored row: only the catalogue's own sentences are called.
  const sentence = Object.hasOwn(sentences, type) ? sentences[type] : undefined;
  return typeof sentence === "function" ? sentence(params, whenOf(params, locale)) : "";
}
