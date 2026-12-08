import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { Skeleton } from "@/shared/ui/skeleton";
import { inquiryPageQuery } from "../inquiries-queries";

/** Inquiries taking answers, leads waiting for a first call, and leads this month against last. */
export function InquiryStats() {
  const { t } = useTranslation();
  const stats = useQuery(inquiryPageQuery({ page: 1 })).data?.stats;
  if (!stats) return <Skeleton className="mb-4 h-21 rounded-panel" />;
  const tiles = [
    { key: "open", label: t("inquiries.stats.taking"), value: stats.takingAnswers },
    { key: "new", label: t("inquiries.stats.newLeads"), value: stats.newLeads },
    {
      key: "month",
      label: t("inquiries.stats.thisMonth"),
      value: stats.leadsThisMonth,
      caption: t("inquiries.stats.lastMonth", { count: stats.leadsLastMonth }),
    },
  ];
  return (
    <dl className="mb-4 grid grid-cols-3 gap-2.5 tablet:gap-3.5">
      {tiles.map((tile) => (
        <div key={tile.key} className="grid content-start gap-1 rounded-panel bg-surface p-3.5">
          <dt className="text-xs font-bold text-ink-muted">{tile.label}</dt>
          <dd className="text-2xl font-extrabold tabular-nums">{tile.value}</dd>
          {tile.caption && <dd className="text-xs text-ink-muted">{tile.caption}</dd>}
        </div>
      ))}
    </dl>
  );
}
