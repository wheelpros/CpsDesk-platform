import { createContext, useContext } from "react";
import type { Agency } from "@cpsdesk/contracts";

export const AgencyContext = createContext<Agency | null>(null);

/** The agency this host belongs to. Only rendered under a resolved agency. */
export function useAgency(): Agency {
  const agency = useContext(AgencyContext);
  if (!agency) throw new Error("useAgency outside AgencyContext");
  return agency;
}
