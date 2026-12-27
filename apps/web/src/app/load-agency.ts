import type { Agency } from "@cpsdesk/contracts";
import { ApiRequestError } from "@/shared/lib/api";
import { shellApi } from "./shell/shell-api";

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
