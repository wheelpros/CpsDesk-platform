import {
  agencySchema,
  movedAgencySchema,
  shellCountsSchema,
  type Agency,
  type MovedAgency,
  type ShellCounts,
} from "@cpsdesk/contracts";
import { request } from "@/shared/lib/api";

/** What the shell itself needs: the host's agency and the menu's counts. */
export const shellApi = {
  agency: (): Promise<Agency> => request(agencySchema, "/agency"),
  /** Where the agency went, on an address it no longer uses. */
  movedAgency: (): Promise<MovedAgency> => request(movedAgencySchema, "/agency/moved"),
  counts: (): Promise<ShellCounts> => request(shellCountsSchema, "/shell/counts"),
};
