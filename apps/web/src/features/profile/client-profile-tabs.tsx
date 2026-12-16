import { useNavigate, useSearch } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import type { MyProfile } from "@cpsdesk/contracts";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/shared/ui/tabs";
import { CompanyCard } from "./company/company-card";
import { PersonalSection } from "./personal-section";
import type { ProfileTab } from "./profile-tabs";
import { TeamCard } from "./team/team-card";

interface ClientProfileTabsProps {
  profile: MyProfile;
  company: NonNullable<MyProfile["company"]>;
}

// The two forms stay mounted, so changing tabs never loses what was typed.
const KEPT = "data-[state=inactive]:hidden";

export function ClientProfileTabs({ profile, company }: ClientProfileTabsProps) {
  const { t } = useTranslation();
  const { tab = "details" } = useSearch({ from: "/app/profile" });
  const navigate = useNavigate({ from: "/profile" });
  const open = (next: ProfileTab) =>
    void navigate({ search: { tab: next === "details" ? undefined : next }, replace: true });

  return (
    <Tabs
      value={tab}
      onValueChange={(next) => open(next as ProfileTab)}
      className="grid gap-4 wide:gap-5.5"
    >
      <TabsList
        aria-label={t("profile.tabs")}
        className="max-w-full justify-self-start overflow-x-auto"
      >
        <TabsTrigger value="details">{t("profile.details.title")}</TabsTrigger>
        <TabsTrigger value="company">{t("profile.company.title")}</TabsTrigger>
        <TabsTrigger value="team">{t("profile.team.title")}</TabsTrigger>
      </TabsList>
      <TabsContent value="details" forceMount className={KEPT}>
        <PersonalSection profile={profile} />
      </TabsContent>
      <TabsContent value="company" forceMount className={KEPT}>
        <CompanyCard profile={profile} company={company} />
      </TabsContent>
      <TabsContent value="team">
        <TeamCard />
      </TabsContent>
    </Tabs>
  );
}
