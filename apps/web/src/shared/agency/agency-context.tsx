import { createContext, useContext } from "react";
import { useTranslation } from "react-i18next";
import type { Agency } from "@cpsdesk/contracts";
import { nowIn, todayIn } from "@/shared/lib/time/today-in";

/** The host's agency, cached for the whole visit; Settings refreshes it after a change. */
export const AGENCY_KEY = ["agency"] as const;
/** The sign-in page's slides; kept, like the agency, when someone signs out. */
export const AGENCY_SLIDES_KEY = [...AGENCY_KEY, "slides"] as const;

export const AgencyContext = createContext<Agency | null>(null);

/** The agency this host belongs to. Only rendered under a resolved agency. */
export function useAgency(): Agency {
  const agency = useContext(AgencyContext);
  if (!agency) throw new Error("useAgency outside AgencyContext");
  return agency;
}

/** The calendar day it is now where the agency is, the one its projects follow. */
export function useAgencyToday(): string {
  return todayIn(useAgency().timeZone);
}

/** Reads the date and time where the agency is, at the moment it is called: YYYY-MM-DDTHH:mm. */
export function useAgencyClock(): () => string {
  const { timeZone } = useAgency();
  return () => nowIn(timeZone);
}

/** The agency's name in the language on screen. */
export function useAgencyName(): string {
  const agency = useAgency();
  const { i18n } = useTranslation();
  return i18n.language === "ar" ? (agency.nameAr ?? agency.name) : agency.name;
}
