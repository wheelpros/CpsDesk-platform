import { useQuery } from "@tanstack/react-query";
import { Inbox, Radio, TrendingUp, Trophy } from "lucide-react";
import { useTranslation } from "react-i18next";
import { StatTiles } from "@/shared/ui/stat-tiles";
import { inquiryPageQuery } from "../inquiries-queries";

/**
 * Inquiries taking answers, leads waiting for a first call (a shortcut to
 * them), leads this month against last, and leads won this month.
 */
export function InquiryStats({ onNewLeads }: { onNewLeads: () => void }) {
  const { t } = useTranslation();
  const stats = useQuery(inquiryPageQuery({ page: 1 })).data?.stats;
  const change = stats ? stats.leadsThisMonth - stats.leadsLastMonth : 0;
  return (
    <StatTiles
      label={t("inquiries.stats.label")}
      tiles={[
        { label: t("inquiries.stats.taking"), value: stats?.takingAnswers ?? "—", icon: Radio },
        {
          label: t("inquiries.stats.newLeads"),
          value: stats?.newLeads ?? "—",
          icon: Inbox,
          tone: stats?.newLeads ? "warn" : undefined,
          onClick: onNewLeads,
        },
        {
          label: t("inquiries.stats.thisMonth"),
          value: stats?.leadsThisMonth ?? "—",
          icon: TrendingUp,
          trend: stats && { change, label: t("inquiries.stats.onLastMonth") },
        },
        { label: t("inquiries.stats.won"), value: stats?.wonThisMonth ?? "—", icon: Trophy },
      ]}
    />
  );
}
