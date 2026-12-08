import type { LeadDetail } from "@cpsdesk/contracts";
import { useQueryClient } from "@tanstack/react-query";
import { shellCountsQuery } from "@/app/shell/shell-queries";
import { INQUIRIES, leadQuery } from "../../inquiries-queries";

/**
 * After a change to a lead: the sheet shows the lead the API sent back at
 * once, and the lists, counts and menu badge catch up behind it.
 */
export function useLeadUpdate() {
  const queryClient = useQueryClient();
  return async (lead: LeadDetail) => {
    queryClient.setQueryData(leadQuery(lead.id).queryKey, lead);
    await Promise.all([
      queryClient.invalidateQueries({
        queryKey: INQUIRIES,
        predicate: (query) => query.queryKey[1] !== "lead",
      }),
      queryClient.invalidateQueries({ queryKey: shellCountsQuery.queryKey }),
    ]);
  };
}
