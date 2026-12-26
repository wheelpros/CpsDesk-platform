import type { AssignableStaffRole, ManagerChoice, StaffMember } from "@cpsdesk/contracts";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { ApiRequestError } from "@/shared/lib/api";
import { staffRoleChangeQuery } from "../../staff-api";

export type Keep = ManagerChoice["keep"];

/** What a newly picked role would do, and the answers it needs before it is saved. */
export function useRoleChange(person: StaffMember, role: AssignableStaffRole | undefined) {
  const active = Boolean(role) && role !== person.role;
  const preview = useQuery({ ...staffRoleChangeQuery(person.id, role!), enabled: active });
  const [keeps, setKeeps] = useState<Readonly<Record<string, Keep>>>({});
  const [clearExceptions, setClearExceptions] = useState(false);
  const [asked, setAsked] = useState(false);

  const effect = active ? preview.data : undefined;
  const conflicts = effect?.conflicts ?? [];
  const managerChoices = conflicts.flatMap(({ client }) => {
    const keep = keeps[client.id];
    return keep ? [{ clientId: client.id, keep }] : [];
  });
  const settled = managerChoices.length === conflicts.length;

  return {
    active,
    preview,
    loading: active && preview.isPending,
    keeps,
    keep: (clientId: string, keep: Keep) => setKeeps((now) => ({ ...now, [clientId]: keep })),
    clearExceptions,
    setClearExceptions,
    missingChoice: asked && !settled,
    /** Whether every client has its Account Manager chosen; asks for them otherwise. */
    isSettled: () => {
      setAsked(true);
      return settled;
    },
    answers: {
      managerChoices,
      clearExceptions: Boolean(effect?.exceptions.length) && clearExceptions,
    },
    /** A client can get an Account Manager while the form is open. */
    refreshAfter: (error: Error) => {
      if (error instanceof ApiRequestError && error.code === "account_manager_conflict")
        void preview.refetch();
    },
  };
}
export type RoleChange = ReturnType<typeof useRoleChange>;
