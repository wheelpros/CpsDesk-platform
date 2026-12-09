import { INTL_LOCALES, type Locale, type NotificationType } from "@cpsdesk/contracts";
import { iso, SENTENCES, type Params } from "./sentences";

/** A meeting's time in the reader's language and the meeting's own time zone. */
function whenOf(params: Params, locale: Locale): string {
  if (typeof params.startsAt !== "string") return "";
  const format = new Intl.DateTimeFormat(INTL_LOCALES[locale], {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: String(params.timeZone || "UTC"),
  });
  return iso(format.format(new Date(params.startsAt)));
}

/** The one line a push shows for a notice. */
export function notificationSentence(type: NotificationType, params: Params, locale: Locale) {
  const sentences = SENTENCES[locale];
  // The type comes from a stored row: only the catalogue's own sentences are called.
  const sentence = Object.hasOwn(sentences, type) ? sentences[type] : undefined;
  return typeof sentence === "function" ? sentence(params, whenOf(params, locale)) : "";
}
