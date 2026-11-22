import { agencySchema, shellCountsSchema, type Agency, type ShellCounts } from "@cpsdesk/contracts";
import { request } from "@/shared/lib/api";

/** What the shell itself needs: the host's agency and the menu's counts. */
export const shellApi = {
  agency: (): Promise<Agency> => request(agencySchema, "/agency"),
  counts: (): Promise<ShellCounts> => request(shellCountsSchema, "/shell/counts"),
};
