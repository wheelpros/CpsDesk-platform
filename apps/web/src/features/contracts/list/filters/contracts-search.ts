import {
  CONTRACT_FILTERS,
  CONTRACT_SORTS,
  CONTRACT_TYPES,
  type ContractsQuery,
} from "@cpsdesk/contracts";
import { z } from "zod";

/** The list's filters as they sit in the address, so opening a contract and coming back keeps them. */
export const contractsSearchSchema = z.object({
  page: z.coerce.number().int().min(1).optional().catch(undefined),
  q: z.string().max(150).optional().catch(undefined),
  client: z.uuid().optional().catch(undefined),
  status: z.enum(CONTRACT_FILTERS).optional().catch(undefined),
  type: z.enum(CONTRACT_TYPES).optional().catch(undefined),
  sort: z.enum(CONTRACT_SORTS).optional().catch(undefined),
});
export type ContractsSearch = z.infer<typeof contractsSearchSchema>;

const FILTER_KEYS = ["client", "status", "type"] as const;

/** How many filters are on, for the phone's badge. Sorting another way counts too. */
export const activeFilters = (search: ContractsSearch) =>
  FILTER_KEYS.filter((key) => search[key] !== undefined).length +
  (search.sort && search.sort !== "newest" ? 1 : 0);

export const isFiltered = (search: ContractsSearch) =>
  activeFilters(search) > 0 || Boolean(search.q);

/** What the API is asked for the filters in the address. */
export const contractsQueryOf = ({ page, q, client, status, type, sort }: ContractsSearch) =>
  ({
    page: page ?? 1,
    q: q?.trim() || undefined,
    client,
    status,
    type,
    sort: sort ?? "newest",
  }) satisfies ContractsQuery;
