import { useQuery } from "@tanstack/react-query";
import { useNavigate, useParams, useSearch } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { AskManagerButton } from "@/features/messages/ask-manager/ask-manager-button";
import { PageHeader } from "@/shared/ui/page-header";
import { Skeleton } from "@/shared/ui/skeleton";
import { ClientPhaseDetail } from "../client/client-phase-detail";
import { LoadFailure } from "@/shared/ui/load-failure";
import { phaseQuery } from "../projects-queries";
import type { PhasePageTab } from "./phase-page-tabs";
import { StaffPhaseView } from "./staff-phase-view";

/** One address for both: staff get the whole phase, a client only its live, client-facing part. */
export function PhasePage() {
  const { t } = useTranslation();
  const { id, phaseId } = useParams({ from: "/app/projects/$id/phases/$phaseId" });
  const { tab = "phase" } = useSearch({ from: "/app/projects/$id/phases/$phaseId" });
  const navigate = useNavigate({ from: "/projects/$id/phases/$phaseId" });
  const phase = useQuery(phaseQuery(id, phaseId));
  const setTab = (next: PhasePageTab) =>
    void navigate({ search: { tab: next === "phase" ? undefined : next }, replace: true });
  const back = { to: "/projects/$id" as const, params: { id }, label: t("projects.backToProject") };

  if (phase.data?.view === "staff")
    return <StaffPhaseView phase={phase.data} tab={tab} onTab={setTab} />;
  return (
    <section>
      <PageHeader
        title={phase.data?.title ?? t("projects.phases.title")}
        back={back}
        actions={
          phase.data && (
            <AskManagerButton
              link={{ type: "phase", id: phaseId, projectId: id, title: phase.data.title }}
            />
          )
        }
      />
      {phase.data?.view === "client" && <ClientPhaseDetail phase={phase.data} />}
      {phase.isPending && <Skeleton className="h-64 rounded-panel" />}
      {phase.isError && <LoadFailure error={phase.error} />}
    </section>
  );
}
