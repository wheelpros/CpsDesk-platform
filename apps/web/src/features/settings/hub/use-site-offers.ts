import { useConnectedApps } from "@/features/connected-apps/use-connected-apps";
import { useAgency } from "@/shared/agency/agency-context";
import type { SiteOffers } from "./settings-sections";

/** What only some sites have, for the sections that depend on it. */
export function useSiteOffers(): SiteOffers {
  const { managed } = useConnectedApps();
  const { givesDemoLinks } = useAgency();
  return { managesApps: managed, givesDemoLinks };
}
