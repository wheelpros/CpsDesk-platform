import { useTranslation } from "react-i18next";
import type { MyProfile } from "@cpsdesk/contracts";
import { DetailField, DetailGrid } from "@/features/clients/detail-field";
import { Card, CardDescription, CardHeader, CardTitle } from "@/shared/ui/card";
import { CompanyForm } from "./company-form";

interface CompanyCardProps {
  profile: MyProfile;
  company: NonNullable<MyProfile["company"]>;
}

/** The client's company: the owner edits it, a teammate reads it. */
export function CompanyCard({ profile, company }: CompanyCardProps) {
  const { t } = useTranslation();
  const hint = company.isOwner ? "profile.company.hint" : "profile.company.ownerOnly";
  return (
    <Card aria-labelledby="profile-company">
      <CardHeader>
        <div>
          <CardTitle id="profile-company">{t("profile.company.title")}</CardTitle>
          <CardDescription>{t(hint)}</CardDescription>
        </div>
      </CardHeader>
      {company.isOwner ? (
        <CompanyForm profile={profile} company={company} />
      ) : (
        <CompanyFacts company={company} />
      )}
    </Card>
  );
}

function CompanyFacts({ company }: Pick<CompanyCardProps, "company">) {
  const { t } = useTranslation();
  return (
    <DetailGrid>
      <DetailField label={t("profile.company.name")}>
        <bdi>{company.name}</bdi>
      </DetailField>
      <DetailField label={t("clientProfile.details.website")}>
        {company.website && (
          <a
            href={company.website}
            target="_blank"
            rel="noopener noreferrer"
            className="font-bold break-all text-ink underline"
          >
            <span dir="ltr">{company.website.replace(/^https?:\/\//, "")}</span>
          </a>
        )}
      </DetailField>
      <DetailField label={t("profile.company.description")} wide>
        {company.description && <bdi className="whitespace-pre-line">{company.description}</bdi>}
      </DetailField>
    </DetailGrid>
  );
}
