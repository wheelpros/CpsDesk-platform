import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { LoadFailure } from "@/shared/ui/load-failure";
import { PageHeader } from "@/shared/ui/page-header";
import { Skeleton } from "@/shared/ui/skeleton";
import { myProfileQuery } from "./profile-api";
import { ProfileEditor } from "./profile-editor";

/** Your own page, the same for staff and clients: photo, contact details and password. */
export function ProfilePage() {
  const { t } = useTranslation();
  const profile = useQuery(myProfileQuery);
  return (
    <section className="grid gap-4 wide:gap-5.5">
      <PageHeader title={t("nav.profile")} description={t("profile.subtitle")} className="mb-0" />
      {profile.isPending && <Skeleton className="h-44 rounded-panel" />}
      {profile.isError && <LoadFailure error={profile.error} />}
      {profile.data && <ProfileEditor profile={profile.data} />}
    </section>
  );
}
