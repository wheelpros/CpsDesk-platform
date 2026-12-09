import type { InquiryOwners } from "@cpsdesk/contracts";
import { useTranslation } from "react-i18next";
import { useFormatDate } from "@/shared/lib/time/dates";
import { dayToDate } from "@/shared/ui/date-picker";
import { FormCard } from "@/shared/ui/form-steps/form-card";
import { publicLinkOf } from "../../../common/public-link";
import type { InquiryFormValues } from "../../model/inquiry-form-schema";

interface PreviewSummaryProps {
  values: InquiryFormValues;
  owners: InquiryOwners["items"];
}

/** The link, owner, closing day and whether answers are taken, as they will be saved. */
export function PreviewSummary({ values, owners }: PreviewSummaryProps) {
  const { t } = useTranslation();
  const formatDate = useFormatDate();
  const owner = owners.find((person) => person.id === values.ownerUserId);
  const facts = [
    {
      label: t("inquiries.builder.preview.link"),
      value: values.slug ? <span dir="ltr">{publicLinkOf(values.slug.trim())}</span> : "—",
    },
    { label: t("inquiries.builder.owner"), value: owner ? <bdi>{owner.name}</bdi> : "—" },
    {
      label: t("inquiries.builder.closesOn"),
      value: values.closesOn
        ? formatDate(dayToDate(values.closesOn).toISOString())
        : t("inquiries.builder.noClosingDay"),
    },
    {
      label: t("inquiries.builder.takingAnswers"),
      value: t(
        values.takingAnswers ? "inquiries.builder.preview.yes" : "inquiries.builder.preview.no",
      ),
    },
  ];
  return (
    <FormCard>
      <dl className="grid gap-3.5 tablet:grid-cols-2">
        {facts.map((fact) => (
          <div key={fact.label} className="grid min-w-0 gap-0.5">
            <dt className="text-xs font-bold text-ink-muted">{fact.label}</dt>
            <dd className="truncate">{fact.value}</dd>
          </div>
        ))}
      </dl>
    </FormCard>
  );
}
