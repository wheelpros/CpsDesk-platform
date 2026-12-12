import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { Card, CardDescription, CardHeader, CardTitle } from "@/shared/ui/card";
import { LoadFailure } from "@/shared/ui/load-failure";
import { Skeleton } from "@/shared/ui/skeleton";
import { companyQuery } from "./company-api";
import { CompanyForm } from "./company-form";

export function CompanyCard() {
  const { t } = useTranslation();
  const details = useQuery(companyQuery);
  return (
    <Card aria-labelledby="settings-company">
      <CardHeader>
        <div>
          <CardTitle id="settings-company">{t("settings.company.title")}</CardTitle>
          <CardDescription>{t("settings.company.description")}</CardDescription>
        </div>
      </CardHeader>
      {details.isPending && <Skeleton className="m-6 h-48" />}
      {details.isError && <LoadFailure error={details.error} />}
      {details.data && <CompanyForm saved={details.data} />}
    </Card>
  );
}
