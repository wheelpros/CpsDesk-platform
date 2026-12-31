import type { Locale } from "@cpsdesk/contracts";
import { useQuery } from "@tanstack/react-query";
import type { TFunction } from "i18next";
import { useTranslation } from "react-i18next";
import { loadTexts } from "@/shared/i18n/load-texts";

/**
 * Texts in a contract's own language, whatever the reader's is. Null while
 * they download; a language that can't be downloaded shows in English.
 */
export function useTextsIn(locale: Locale): TFunction | null {
  const { i18n } = useTranslation();
  const download = useQuery({
    queryKey: ["texts", locale],
    queryFn: () => loadTexts(locale).then(() => true),
    staleTime: Infinity,
  });
  return download.isPending ? null : i18n.getFixedT(locale);
}
