import type { DemoRequest } from "@cpsdesk/contracts";
import { useTranslation } from "react-i18next";
import { useCompanyType } from "../../common/company-type";
import { Fact } from "../../common/fact";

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
      <Fact label={t("sales.columns.type")}>{companyType(request)}</Fact>
      <Fact label={t("sales.requests.facts.message")} className="col-span-full whitespace-pre-line">
        {message ? <bdi>{message}</bdi> : t("sales.requests.facts.noMessage")}
      </Fact>
    </dl>
  );
}
