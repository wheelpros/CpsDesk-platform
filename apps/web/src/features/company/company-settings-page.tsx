import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { LoadFailure } from "@/shared/ui/load-failure";
import { PageHeader } from "@/shared/ui/page-header";
import { Skeleton } from "@/shared/ui/skeleton";
import { myCompanyQuery } from "./company-api";
import { CompanyEditor } from "./company-editor";

/** Settings for a client's owner: the company and the team. Teammates have no Settings. */
export function CompanySettingsPage() {
  const { t } = useTranslation();
  const company = useQuery(myCompanyQuery);
  return (
    <section className="grid gap-4 wide:gap-5.5">
      <PageHeader
        title={t("nav.settings")}
        description={t("companySettings.subtitle")}
        className="mb-0"
      />
      {company.isPending && <Skeleton className="h-44 rounded-panel" />}
      {company.isError && <LoadFailure error={company.error} />}
      {company.data && <CompanyEditor company={company.data} />}
    </section>
  );
}
