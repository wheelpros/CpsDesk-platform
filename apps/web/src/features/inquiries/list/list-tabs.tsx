import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { Badge } from "@/shared/ui/badge";
import { TabsList, TabsTrigger } from "@/shared/ui/tabs";
import { inquiryPageQuery } from "../inquiries-queries";

export type ListTab = "inquiries" | "leads";

/** Inquiries, and All leads with how many are new. */
export function ListTabs() {
  const { t } = useTranslation();
  const fresh = useQuery(inquiryPageQuery({ page: 1 })).data?.stats.newLeads ?? 0;
  return (
    <TabsList aria-label={t("inquiries.tabs.label")} className="mb-3.5">
      <TabsTrigger value="inquiries">{t("inquiries.tabs.inquiries")}</TabsTrigger>
      <TabsTrigger value="leads">
        {t("inquiries.tabs.leads")}
        {fresh > 0 && (
          <Badge variant="warn" size="sm" className="tabular-nums">
            {t("inquiries.tabs.newCount", { count: fresh })}
          </Badge>
        )}
      </TabsTrigger>
    </TabsList>
  );
}
