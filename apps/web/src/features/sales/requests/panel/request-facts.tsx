import type { DemoRequest } from "@cpsdesk/contracts";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { useCompanyType } from "../request-labels";

/** What the visitor filled in on the website. */
export function RequestFacts({ request }: { request: DemoRequest }) {
  const { t } = useTranslation();
  const companyType = useCompanyType();
  const { email, phone, company, message } = request;
  return (
    <dl className="grid grid-cols-2 gap-4.5 border-t border-line pt-5 wrap-anywhere">
      <Fact label={t("sales.requests.facts.email")}>
        <span dir="ltr">{email}</span>
      </Fact>
      <Fact label={t("sales.requests.facts.phone")}>
        {phone ? <span dir="ltr">{phone}</span> : t("sales.requests.facts.noPhone")}
      </Fact>
      <Fact label={t("sales.requests.facts.company")}>
        <bdi>{company}</bdi>
      </Fact>
      <Fact label={t("sales.requests.columns.type")}>{companyType(request)}</Fact>
      <Fact label={t("sales.requests.facts.message")} className="col-span-full whitespace-pre-line">
        {message ? <bdi>{message}</bdi> : t("sales.requests.facts.noMessage")}
      </Fact>
    </dl>
  );
}

interface FactProps {
  label: string;
  className?: string;
  children: ReactNode;
}

function Fact({ label, className, children }: FactProps) {
  return (
    <div className={className}>
      <dt className="text-xs text-ink-muted">{label}</dt>
      <dd className="mt-0.5">{children}</dd>
    </div>
  );
}
