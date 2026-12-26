import type { AuditChange } from "@cpsdesk/contracts";
import type { TFunction } from "i18next";
import { formatDate, dateLocaleOf } from "@/shared/lib/time/dates";

const isBlank = (value: unknown) =>
  value === null || value === undefined || value === "" || (Array.isArray(value) && !value.length);

function dateTime(iso: string, language: string): string {
  return new Intl.DateTimeFormat(dateLocaleOf(language), {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(iso));
}

/**
 * One before or after value as the reader says it, or null when there was
 * none. Names, titles and other typed text come back as they were written.
 */
export function formatChange(
  kind: AuditChange["kind"],
  value: unknown,
  t: TFunction,
  language: string,
): string | null {
  if (isBlank(value)) return null;
  switch (kind.kind) {
    case "date":
      return formatDate(String(value), language);
    case "datetime":
      return dateTime(String(value), language);
    case "minutes":
      return t("tracking.minutes", { count: Number(value) });
    case "percent":
      return `${Number(value)}%`;
    case "people":
      return (value as (string | null)[])
        .map((name) => name ?? t("tracking.removed"))
        .join(language.startsWith("ar") ? "، " : ", ");
    case "permission":
      return t(`tracking.permission.${String(value)}`);
    case "status":
      return t(`tracking.status.${kind.of}.${String(value)}`, { defaultValue: String(value) });
    default:
      return String(value);
  }
}

/** Typed text keeps its own direction; words the app supplies follow the page. */
export const isTypedText = (kind: AuditChange["kind"]) =>
  kind.kind === "text" || kind.kind === "person" || kind.kind === "people";
