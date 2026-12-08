import { createContext, useContext } from "react";
import { useTranslation } from "react-i18next";
import type { Agency } from "@cpsdesk/contracts";
import { todayIn } from "@/shared/lib/time/today-in";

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

/** The agency's name in the language on screen. */
export function useAgencyName(): string {
  const agency = useAgency();
  const { i18n } = useTranslation();
  return i18n.language === "ar" ? (agency.nameAr ?? agency.name) : agency.name;
}
