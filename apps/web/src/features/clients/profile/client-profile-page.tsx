import { useQuery } from "@tanstack/react-query";
import { useParams } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { useFormatDate } from "@/shared/lib/dates";
import { Badge } from "@/shared/ui/badge";
import { PageHeader } from "@/shared/ui/page-header";
import { Skeleton } from "@/shared/ui/skeleton";
import { ClientHeader } from "../client-header";
import { clientProfileQuery } from "../clients-queries";
import { NotFoundOrFailed } from "../not-found-or-failed";

/** A client's page for staff. */
export function ClientProfilePage() {
  const { t } = useTranslation();
  const formatDate = useFormatDate();
  const { id } = useParams({ from: "/app/clients/$id" });
  const profile = useQuery(clientProfileQuery(id));

  return (
    <section>
      <PageHeader
        title={t("clientProfile.title")}
        description={t("clientProfile.subtitle")}
        back={{ to: "/clients", label: t("clients.backToList") }}
      />
      {profile.isPending && <Skeleton className="h-28 rounded-panel" />}
      {profile.isError && <NotFoundOrFailed error={profile.error} />}
      {profile.data && (
        <ClientHeader
          name={profile.data.name}
          photoUrl={profile.data.owner?.photoUrl}
          subtitle={t("clientProfile.joined", { date: formatDate(profile.data.createdAt) })}
          badge={<Badge variant="success">{t("clients.status.approved")}</Badge>}
        />
      )}
    </section>
  );
}
