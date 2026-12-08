import type { InquiryDetail } from "@cpsdesk/contracts";
import { ExternalLink, Link2 } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useFormatDate } from "@/shared/lib/time/dates";
import { buttonVariants } from "@/shared/ui/button";
import { Card } from "@/shared/ui/card";
import { dayToDate } from "@/shared/ui/date-picker";
import { stateOf } from "../common/inquiry-labels";
import { publicLinkOf } from "../common/public-link";

/** Who follows it up, its reference and dates, and the link people answer through. */
export function InquiryFacts({ inquiry }: { inquiry: InquiryDetail }) {
  const { t } = useTranslation();
  const formatDate = useFormatDate();
  const link = publicLinkOf(inquiry.slug);
  const facts = [
    { label: t("inquiries.details.owner"), value: <bdi>{inquiry.owner.name}</bdi> },
    {
      label: t("inquiries.details.reference"),
      value: inquiry.reference ? <span dir="ltr">{inquiry.reference}</span> : "—",
    },
    { label: t("inquiries.details.created"), value: formatDate(inquiry.createdAt) },
    {
      label: t("inquiries.details.closes"),
      value: inquiry.closesOn
        ? formatDate(dayToDate(inquiry.closesOn).toISOString())
        : t("inquiries.details.never"),
    },
  ];
  return (
    <Card className="grid gap-4 p-4 tablet:p-6">
      <dl className="grid grid-cols-2 gap-3.5 tablet:grid-cols-4">
        {facts.map((fact) => (
          <div key={fact.label} className="grid gap-0.5">
            <dt className="text-xs font-bold text-ink-muted">{fact.label}</dt>
            <dd>{fact.value}</dd>
          </div>
        ))}
      </dl>
      <div className="grid gap-1.5">
        <div className="flex flex-wrap items-center gap-2.5 rounded-control border border-line px-3.5 py-2.5">
          <Link2 className="size-4 shrink-0 text-ink-muted" aria-hidden />
          <span className="min-w-0 flex-1 truncate text-start text-sm">
            <span dir="ltr">{link}</span>
          </span>
          <a
            href={link}
            target="_blank"
            rel="noreferrer"
            className={buttonVariants({ variant: "secondary", size: "sm" })}
          >
            <ExternalLink aria-hidden className="rtl:-scale-x-100" />
            {t("inquiries.action.openForm")}
          </a>
        </div>
        <p className="text-xs text-ink-muted">{t(`inquiries.link.${stateOf(inquiry)}`)}</p>
      </div>
    </Card>
  );
}
