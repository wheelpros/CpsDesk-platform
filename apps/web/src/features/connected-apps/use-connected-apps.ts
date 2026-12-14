import { isDirector } from "@cpsdesk/permissions";
import type { Role } from "@cpsdesk/permissions";
import { useQuery } from "@tanstack/react-query";
import { useCurrentUser } from "@/features/auth/use-session";
import { availabilityQuery } from "./connections-api";

/** Whether this person has connections of their own, and whether they set the rules. */
export function useConnectedApps() {
  const { user } = useCurrentUser();
  const staff = user?.kind === "staff";
  const available = useQuery({ ...availabilityQuery(user?.id ?? ""), enabled: staff });
  const open = staff && available.data === true;
  return {
    open,
    managed: open && isDirector({ kind: "staff", role: user.role as Role | null }),
    pending: staff && available.isPending,
  };
}
