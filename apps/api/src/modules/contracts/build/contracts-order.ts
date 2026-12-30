import type { ContractsQuery } from "@cpsdesk/contracts";
import { asc, contracts, desc, sql, type SQL } from "@cpsdesk/db";

/** Undated drafts and unnamed ones come last. */
export const CONTRACTS_ORDER: Record<ContractsQuery["sort"], SQL[]> = {
  newest: [desc(contracts.createdAt), desc(contracts.id)],
  ends: [sql`"contracts"."ends_on" asc nulls last`, asc(contracts.id)],
  title: [sql`nullif(lower("contracts"."title"), '') asc nulls last`, asc(contracts.number)],
};
