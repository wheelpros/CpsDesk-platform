import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { LoadFailure } from "@/shared/ui/load-failure";
import { PageHeader } from "@/shared/ui/page-header";
import { Skeleton } from "@/shared/ui/skeleton";
import { ProfileHeader } from "./account/profile-header";
import { ClientProfileTabs } from "./client-profile-tabs";
import { PersonalSection } from "./personal-section";
import { myProfileQuery } from "./profile-api";

/** Your own page. Staff see their details; a client also has their company and team, in tabs. */
export function ProfilePage() {
  const { t } = useTranslation();
  const profile = useQuery(myProfileQuery);
  const company = profile.data?.company;

  return (
    <section className="grid gap-4 wide:gap-5.5">
      <PageHeader
        title={t("profile.title")}
        description={t(company ? "profile.subtitle" : "profile.personalSubtitle")}
        className="mb-0"
      />
      {profile.isPending && <Skeleton className="h-40 rounded-panel" />}
      {profile.isError && <LoadFailure error={profile.error} />}
      {profile.data && (
        <>
          <ProfileHeader profile={profile.data} />
          {company ? (
            <ClientProfileTabs profile={profile.data} company={company} />
          ) : (
            <PersonalSection profile={profile.data} />
          )}
        </>
      )}
    </section>
  );
}
