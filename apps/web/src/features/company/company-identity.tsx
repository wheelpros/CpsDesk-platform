import { useQuery } from "@tanstack/react-query";
import { Globe, Users } from "lucide-react";
import { useTranslation } from "react-i18next";
import type { MyCompany } from "@cpsdesk/contracts";
import { Badge } from "@/shared/ui/badge";
import type { ImageDraft } from "@/shared/ui/image-field/use-image-draft";
import { IdentityCard, IdentityFact } from "@/shared/ui/settings/identity-card";
import { TabsList, TabsTrigger } from "@/shared/ui/tabs";
import { myTeamQuery } from "./company-api";

interface CompanyIdentityProps {
  company: MyCompany;
  image: ImageDraft;
  isPending: boolean;
}

const TAB =
  "h-12 rounded-none border-b-3 border-transparent px-1.5 text-[15px] data-[state=active]:border-brand data-[state=active]:bg-transparent data-[state=active]:shadow-none";

/** The company at a glance: logo, name, website and people, with the page's tabs under them. */
export function CompanyIdentity({ company, image, isPending }: CompanyIdentityProps) {
  const { t } = useTranslation();
  const people = useQuery(myTeamQuery).data?.people.length;
  return (
    <IdentityCard
      name={company.name}
      image={image}
      kind="logo"
      imageLabels={{
        add: t("companySettings.logo.add"),
        change: t("companySettings.logo.change"),
        remove: t("companySettings.logo.remove"),
      }}
      isPending={isPending}
      footer={
        <TabsList
          aria-label={t("companySettings.sections")}
          className="flex gap-5 rounded-none border-t border-line bg-transparent px-4 py-0 tablet:px-6"
        >
          <TabsTrigger value="company" className={TAB}>
            {t("companySettings.company.tab")}
          </TabsTrigger>
          <TabsTrigger value="team" className={TAB}>
            {t("companySettings.team.tab")}
            {people !== undefined && (
              <Badge size="sm" aria-hidden>
                {people}
              </Badge>
            )}
          </TabsTrigger>
        </TabsList>
      }
    >
      {company.website && (
        <IdentityFact icon={<Globe aria-hidden />}>
          <span dir="ltr" className="break-all">
            {company.website.replace(/^https?:\/\//, "")}
          </span>
        </IdentityFact>
      )}
      {people !== undefined && (
        <IdentityFact icon={<Users aria-hidden />}>
          {t("companySettings.people", { count: people })}
        </IdentityFact>
      )}
    </IdentityCard>
  );
}
