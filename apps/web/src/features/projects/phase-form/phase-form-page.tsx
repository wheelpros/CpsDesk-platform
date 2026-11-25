import { useQuery } from "@tanstack/react-query";
import { useParams } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { PageHeader } from "@/shared/ui/page-header";
import { Skeleton } from "@/shared/ui/skeleton";
import { LoadFailure } from "@/shared/ui/load-failure";
import { phaseQuery, projectQuery, teamOptionsQuery } from "../projects-queries";
import { PhaseForm } from "./phase-form";

export function NewPhasePage() {
  const { t } = useTranslation();
  const { id } = useParams({ from: "/app/projects/$id/phases/new" });
  return (
    <section>
      <PageHeader
        title={t("projects.phaseForm.newTitle")}
        description={t("projects.phaseForm.newSubtitle")}
        back={{ to: "/projects/$id", params: { id }, label: t("projects.backToProject") }}
      />
      <FormLoader projectId={id} />
    </section>
  );
}

export function EditPhasePage() {
  const { t } = useTranslation();
  const { id, phaseId } = useParams({ from: "/app/projects/$id/phases/$phaseId/edit" });
  return (
    <section>
      <PageHeader
        title={t("projects.phaseForm.editTitle")}
        description={t("projects.phaseForm.editSubtitle")}
        back={{
          to: "/projects/$id/phases/$phaseId",
          params: { id, phaseId },
          label: t("projects.phaseForm.backToPhase"),
        }}
      />
      <FormLoader projectId={id} phaseId={phaseId} />
    </section>
  );
}

/** The form only once its project, team and phase are in; a refusal shows instead (U-11). */
function FormLoader({ projectId, phaseId }: { projectId: string; phaseId?: string }) {
  const project = useQuery(projectQuery(projectId));
  const team = useQuery(teamOptionsQuery(projectId));
  const phase = useQuery({ ...phaseQuery(projectId, phaseId ?? ""), enabled: Boolean(phaseId) });
  const failed = project.error ?? team.error ?? (phaseId ? phase.error : null);
  if (failed) return <LoadFailure error={failed} />;
  if (!project.data || !team.data || (phaseId && !phase.data)) {
    return <Skeleton className="h-96 rounded-panel" />;
  }
  if (project.data.view !== "staff") return <LoadFailure status={403} />;
  const existing = phase.data?.view === "staff" ? phase.data : undefined;
  const allowed = phaseId ? existing?.can.edit : project.data.can.addPhase;
  if (!allowed) return <LoadFailure status={403} />;
  return <PhaseForm project={project.data} people={team.data.people} phase={existing} />;
}
