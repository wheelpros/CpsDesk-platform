import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { PageHeader } from "@/shared/ui/page-header";
import { Skeleton } from "@/shared/ui/skeleton";
import { PhotoCard } from "./account/photo-card";
import { myProfileQuery } from "./profile-api";
import { ProfileForm } from "./account/profile-form";
import { TeamCard } from "./team/team-card";

/** A client's Profile & Settings, as the original profile.html: photo, details, company, team. */
export function ProfilePage() {
  const { t } = useTranslation();
  const profile = useQuery(myProfileQuery);

  return (
    <section className="max-w-215">
      <PageHeader title={t("profile.title")} description={t("profile.subtitle")} />
      {profile.isPending && <Skeleton className="h-40 rounded-panel" />}
      {profile.isError && (
        <p role="alert" className="text-danger">
          {t("errors.loadFailed")}
        </p>
      )}
      {profile.data && (
        <>
          <PhotoCard name={profile.data.name} photoUrl={profile.data.photoUrl} />
          <ProfileForm profile={profile.data} />
          {profile.data.company && <TeamCard />}
        </>
      )}
    </section>
  );
}
