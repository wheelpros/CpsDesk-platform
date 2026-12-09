import type { Locale } from "@cpsdesk/contracts";
import type { AgencyRow } from "@cpsdesk/db";

/** The agency's name in the language the person reads, for the sender and the email body. */
export function agencyNameIn(agency: AgencyRow, locale: Locale | null): string {
  const language = locale ?? agency.defaultLocale;
  return language === "ar" ? (agency.nameAr ?? agency.name) : agency.name;
}
