import type { Agency, Locale } from "@cpsdesk/contracts";
import { queryOptions, type QueryFunctionContext } from "@tanstack/react-query";
import { AGENCY_KEY } from "@/shared/agency/agency-context";
import { openInLocale, savedLocale } from "@/shared/i18n/i18n";
import { initialLocale, navigatorLanguages } from "@/shared/i18n/initial-locale";
import { ApiRequestError } from "@/shared/lib/api";
import { shellApi } from "./shell/shell-api";

export const agencyQuery = queryOptions({
  queryKey: AGENCY_KEY,
  queryFn: openAgency,
  staleTime: Infinity,
  // By the first render it may have failed for good: its retries are done by then.
  retryOnMount: false,
});

/**
 * The host's agency, once the page speaks the language it opens in. Only the
 * first answer settles that: by a later one the visitor may have picked another,
 * and announcing a language again would make a demo load everything once more.
 */
async function openAgency({ client, queryKey }: QueryFunctionContext): Promise<Agency> {
  const isOpen = client.getQueryData(queryKey) !== undefined;
  const agency = await loadAgency();
  if (!isOpen) await openInLocale(startingLocale(agency));
  return agency;
}

/** The sales desk is in English only; anywhere else the visitor's own language comes first. */
const startingLocale = ({ salesDesk, defaultLocale }: Agency): Locale =>
  salesDesk ? "en" : initialLocale(savedLocale(), navigatorLanguages(), defaultLocale);

/** The host's agency, or the sales desk in its own look, which no other site downloads. */
export async function loadAgency(): Promise<Agency> {
  const agency = await findAgency();
  if (!agency.salesDesk) return agency;
  const { dressSalesDesk } = await import("@/features/sales/site/dress-sales-desk");
  return dressSalesDesk(agency);
}

/**
 * The host's agency. On an address its agency has left, the same page opens at
 * the new one instead: the path and the #token of an emailed link go along.
 */
async function findAgency(): Promise<Agency> {
  try {
    return await shellApi.agency();
  } catch (error) {
    const isUnknownHost = error instanceof ApiRequestError && error.status === 404;
    const moved = isUnknownHost ? await shellApi.movedAgency().catch(() => null) : null;
    if (!moved) throw error;

    const { pathname, search, hash } = window.location;
    window.location.replace(new URL(moved.origin).origin + pathname + search + hash);
    // The page is being replaced: stay on the loading message until it is.
    return new Promise<never>(() => undefined);
  }
}
