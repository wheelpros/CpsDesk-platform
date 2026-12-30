import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { shellCountsQuery } from "@/app/shell/shell-queries";
import { Badge } from "@/shared/ui/badge";
import { HEADER_TABS } from "@/shared/ui/header-tabs";
import { TabsList, TabsTrigger } from "@/shared/ui/tabs";
import { DOCUMENT_TABS } from "./documents-search";

/** Files and Contracts, with how many contracts wait for the reader's signature. */
export function DocumentsTabs() {
  const { t } = useTranslation();
  const toSign = useQuery(shellCountsQuery).data?.contracts ?? 0;
  return (
    <TabsList aria-label={t("documents.tabs.label")} className={HEADER_TABS}>
      {DOCUMENT_TABS.map((tab) => (
        <TabsTrigger key={tab} value={tab}>
          {t(`documents.tabs.${tab}`)}
          {tab === "contracts" && toSign > 0 && (
            <Badge variant="warn" size="sm" className="tabular-nums">
              <span className="sr-only">{t("documents.tabs.toSign", { count: toSign })}</span>
              <span aria-hidden>{toSign}</span>
            </Badge>
          )}
        </TabsTrigger>
      ))}
    </TabsList>
  );
}
