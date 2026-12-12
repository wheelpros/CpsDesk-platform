import type { ReportOptions } from "@cpsdesk/contracts";
import { useTranslation } from "react-i18next";
import { Badge } from "@/shared/ui/badge";
import { HEADER_TABS } from "@/shared/ui/header-tabs";
import { TabsList, TabsTrigger } from "@/shared/ui/tabs";
import { REPORT_TABS, type ReportTab } from "./reports-search";

export const tabsFor = (can: ReportOptions["can"]): ReportTab[] =>
  REPORT_TABS.filter(
    (tab) => tab === "mine" || (tab === "team" ? can.seeTeam : can.manageTemplates),
  );

/** The page's tabs, with how many reports wait for the viewer's review on Team. */
export function ReportTabs({ tabs, toReview }: { tabs: readonly ReportTab[]; toReview: number }) {
  const { t } = useTranslation();
  return (
    <TabsList aria-label={t("reports.tabs.label")} className={HEADER_TABS}>
      {tabs.map((tab) => (
        <TabsTrigger key={tab} value={tab}>
          {t(`reports.tabs.${tab}`)}
          {tab === "team" && toReview > 0 && (
            <Badge variant="warn" size="sm" className="tabular-nums">
              <span className="sr-only">{t("reports.tabs.waiting", { total: toReview })}</span>
              <span aria-hidden>{toReview}</span>
            </Badge>
          )}
        </TabsTrigger>
      ))}
    </TabsList>
  );
}
