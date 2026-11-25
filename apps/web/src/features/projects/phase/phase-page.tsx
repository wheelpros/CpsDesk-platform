import { useQuery } from "@tanstack/react-query";
import { useParams } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { PageHeader } from "@/shared/ui/page-header";
import { Skeleton } from "@/shared/ui/skeleton";
import { ClientPhaseDetail } from "../client/client-phase-detail";
import { LoadFailure } from "@/shared/ui/load-failure";
import { phaseQuery } from "../projects-queries";
import { StaffPhaseView } from "./staff-phase-view";

/** One address for both: staff get the whole phase, a client only its live, client-facing part. */
export function PhasePage() {
  const { t } = useTranslation();
  const { id, phaseId } = useParams({ from: "/app/projects/$id/phases/$phaseId" });
  const phase = useQuery(phaseQuery(id, phaseId));
  const back = { to: "/projects/$id" as const, params: { id }, label: t("projects.backToProject") };

  if (phase.data?.view === "staff") return <StaffPhaseView phase={phase.data} />;
  return (
    <section>
      <PageHeader title={phase.data?.title ?? t("projects.phases.title")} back={back} />
      {phase.data?.view === "client" && <ClientPhaseDetail phase={phase.data} />}
      {phase.isPending && <Skeleton className="h-64 rounded-panel" />}
      {phase.isError && <LoadFailure error={phase.error} />}
    </section>
  );
}
