import { useQuery } from "@tanstack/react-query";
import { useParams } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import type { ClientProfile } from "@cpsdesk/contracts";
import { useCan } from "@/features/auth/use-session";
import { ClientContentPanel } from "@/features/content/profile/client-content-panel";
import { ClientLeadSource } from "@/features/inquiries/slots/client-lead-source";
import { ClientContractsPanel } from "@/features/contracts/profile/client-contracts-panel";
import { ClientFilesPanel } from "@/features/files/profile/client-files-panel";
import { ClientFormsPanels } from "@/features/forms/profile/client-forms-panel";
import { ClientMeetingsPanel } from "@/features/meetings/staff/client-meetings-panel";
import { ClientChatPanel } from "@/features/messages/client-chat/client-chat-panel";
import { ClientSchedulePanel } from "@/features/projects/schedule/client-schedule-panel";
import { useFormatDate } from "@/shared/lib/time/dates";
import { Badge } from "@/shared/ui/badge";
import { PageHeader } from "@/shared/ui/page-header";
import { Skeleton } from "@/shared/ui/skeleton";
import { ClientHeader } from "../client-header";
import { clientProfileQuery } from "../clients-queries";
import { NotFoundOrFailed } from "../not-found-or-failed";
import { DeleteClientButton } from "./account/delete-client-button";
import { DetailsPanel } from "./details/details-panel";
import { PeoplePanel } from "./account/people-panel";
import { TeamPanel } from "./team/team-panel";

/**
 * A client's page for staff, the same stacked panels as the original
 * user-details.html: header, details and note, the client's people, and the
 * staff team, then the client's schedule. Other activity panels arrive with their modules.
 */
export function ClientProfilePage() {
  const { t } = useTranslation();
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
      {profile.data && <Profile client={profile.data} />}
    </section>
  );
}

function Profile({ client }: { client: ClientProfile }) {
  const { t } = useTranslation();
  const can = useCan();
  const formatDate = useFormatDate();
  return (
    <>
      <ClientHeader
        name={client.name}
        photoUrl={client.logoUrl ?? client.owner?.photoUrl}
        subtitle={t("clientProfile.joined", { date: formatDate(client.createdAt) })}
        badge={<Badge variant="success">{t("clients.status.approved")}</Badge>}
        actions={can("clients.delete") && <DeleteClientButton client={client} />}
      />
      <ClientLeadSource clientId={client.id} />
      <DetailsPanel client={client} />
      <PeoplePanel client={client} />
      <TeamPanel clientId={client.id} />
      {can("pages.messages") && <ClientChatPanel clientId={client.id} people={client.people} />}
      {can("pages.projects") && <ClientSchedulePanel clientId={client.id} />}
      <ClientMeetingsPanel clientId={client.id} />
      <ClientFilesPanel clientId={client.id} />
      <ClientContractsPanel clientId={client.id} />
      {can("pages.content") && <ClientContentPanel clientId={client.id} />}
      <ClientFormsPanels clientId={client.id} />
    </>
  );
}
