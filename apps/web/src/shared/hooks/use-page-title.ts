import { useEffect } from "react";
import { useAgencyName } from "@/shared/agency/agency-context";
import { isolate } from "@/shared/lib/bidi";

/** Use the section name in signed-in tabs so record details stay out of browser history. */
export function usePageTitle(title: string, titleIncludesAgency = false) {
  const agency = useAgencyName();
  useEffect(() => {
    document.title = titleIncludesAgency
      ? isolate(title)
      : `${isolate(title)} — ${isolate(agency)}`;
    return () => {
      document.title = agency;
    };
  }, [agency, title, titleIncludesAgency]);
}
