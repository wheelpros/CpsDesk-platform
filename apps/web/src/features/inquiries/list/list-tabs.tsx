import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { Badge } from "@/shared/ui/badge";
import { HEADER_TABS } from "@/shared/ui/header-tabs";
import { TabsList, TabsTrigger } from "@/shared/ui/tabs";
import { inquiryPageQuery } from "../inquiries-queries";

export type ListTab = "inquiries" | "leads";

/** Inquiries, and All leads with how many are new; in the page header, as on other pages. */
export function ListTabs() {
  const { t } = useTranslation();
  const fresh = useQuery(inquiryPageQuery({ page: 1 })).data?.stats.newLeads ?? 0;
  return (
    <TabsList aria-label={t("inquiries.tabs.label")} className={HEADER_TABS}>
      <TabsTrigger value="inquiries">{t("inquiries.tabs.inquiries")}</TabsTrigger>
      <TabsTrigger value="leads">
        {t("inquiries.tabs.leads")}
        {fresh > 0 && (
          <Badge variant="warn" size="sm" className="tabular-nums">
            <span className="sr-only">{t("inquiries.tabs.newCount", { count: fresh })}</span>
            <span aria-hidden>{fresh}</span>
          </Badge>
        )}
      </TabsTrigger>
    </TabsList>
  );
}
