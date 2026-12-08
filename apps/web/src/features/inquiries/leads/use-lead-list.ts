import type { LeadStatus } from "@cpsdesk/contracts";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { useDebouncedValue } from "@/shared/hooks/use-debounced-value";
import { leadPageQuery } from "../inquiries-queries";

/**
 * A page of leads with its search box and status chips, for one inquiry or
 * across them. Any change goes back to page one.
 */
export function useLeadList(fixedInquiry?: string) {
  const [typed, setTyped] = useState("");
  const [status, setStatus] = useState<LeadStatus | null>(null);
  const [inquiry, setInquiry] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const q = useDebouncedValue(typed.trim());
  const leads = useQuery(
    leadPageQuery({
      page,
      q: q || undefined,
      status: status ?? undefined,
      inquiry: fixedInquiry ?? inquiry ?? undefined,
    }),
  );
  const firstPage =
    <T>(set: (value: T) => void) =>
    (value: T) => {
      set(value);
      setPage(1);
    };

  return {
    leads,
    typed,
    status,
    inquiry,
    setPage,
    search: firstPage(setTyped),
    setStatus: firstPage(setStatus),
    setInquiry: firstPage(setInquiry),
    isFiltered: Boolean(q || status || inquiry),
  };
}

export type LeadList = ReturnType<typeof useLeadList>;
