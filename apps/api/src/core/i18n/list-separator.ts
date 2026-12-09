import type { Locale } from "@cpsdesk/contracts";

/** Joins a few short values in a cell, with an Arabic comma in Arabic so no Latin comma lands there. */
export const listSeparatorOf = (locale: Locale) => (locale === "ar" ? "، " : ", ");
