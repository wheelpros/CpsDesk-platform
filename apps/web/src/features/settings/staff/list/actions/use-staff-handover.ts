import type { StaffMember } from "@cpsdesk/contracts";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { staffHoldingsQuery } from "../../staff-api";

/** What someone about to leave holds, and who might take it over. */
export function useStaffHandover(person: StaffMember, enabled: boolean) {
  const [successorId, setSuccessorId] = useState<string | null>(null);
  const holdings = useQuery({
    ...staffHoldingsQuery(person.id, successorId ?? undefined),
    enabled,
  });
  const successor = holdings.data?.successors.find((option) => option.id === successorId) ?? null;
  return { holdings, successorId, successor, setSuccessorId };
}
export type StaffHandover = ReturnType<typeof useStaffHandover>;
