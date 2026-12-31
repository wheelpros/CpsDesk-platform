import type { Locale } from "@cpsdesk/contracts";
import type { TFunction } from "i18next";
import { createContext, useContext } from "react";
import { useAgency } from "@/shared/agency/agency-context";
import { formatDateTime, formatDay } from "@/shared/lib/time/dates";

interface PaperTexts {
  t: TFunction;
  language: Locale;
}

const PaperTextsContext = createContext<PaperTexts | null>(null);
export const PaperTextsProvider = PaperTextsContext.Provider;

/** Texts and dates in the contract's language, not the reader's. */
export function usePaperTexts() {
  const texts = useContext(PaperTextsContext);
  const { timeZone } = useAgency();
  if (!texts) throw new Error("usePaperTexts outside PaperTextsProvider");
  const day = (value: string) => formatDay(value, texts.language);
  return {
    t: texts.t,
    day,
    /** When something happened, on the agency's clock, so both sides read the same time. */
    momentOf: (iso: string) => formatDateTime(iso, texts.language, timeZone),
  };
}
