import { useQuery } from "@tanstack/react-query";
import { useNavigate, useParams, useSearch } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { TO_EDIT } from "@/shared/lib/to-edit";
import { useFreshSteps } from "@/shared/ui/form-steps/use-fresh-steps";
import { PageHeader } from "@/shared/ui/page-header";
import { Skeleton } from "@/shared/ui/skeleton";
import { LoadFailure } from "@/shared/ui/load-failure";
import { phaseQuery, projectQuery, teamOptionsQuery } from "../projects-queries";
import { PhaseForm } from "./phase-form";
import type { PhaseStep } from "./model/phase-steps";

export function NewPhasePage() {
  const { t } = useTranslation();
  const { id } = useParams({ from: "/app/projects/$id/phases/new" });
  const { step = "details" } = useSearch({ from: "/app/projects/$id/phases/new" });
  const navigate = useNavigate();
  const steps = useFreshSteps<PhaseStep>(
    "details",
    step,
    (next) =>
      void navigate({
        to: "/projects/$id/phases/new",
        params: { id },
        search: { step: next },
        replace: true,
      }),
  );
  return (
    <section>
      <PageHeader
        title={t("projects.phaseForm.newTitle")}
        description={t("projects.phaseForm.newSubtitle")}
        back={{ to: "/projects/$id", params: { id }, label: t("projects.backToProject") }}
      />
      <FormLoader projectId={id} {...steps} />
    </section>
  );
}

export function EditPhasePage() {
  const { t } = useTranslation();
  const { id, phaseId } = useParams({ from: "/app/projects/$id/phases/$phaseId/edit" });
  const { step = "details" } = useSearch({ from: "/app/projects/$id/phases/$phaseId/edit" });
  const navigate = useNavigate();
  const onStep = (next: PhaseStep) =>
    void navigate({
      to: "/projects/$id/phases/$phaseId/edit",
      params: { id, phaseId },
      search: { step: next },
      replace: true,
    });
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
      <FormLoader projectId={id} phaseId={phaseId} step={step} onStep={onStep} />
    </section>
  );
}

interface FormLoaderProps {
  projectId: string;
  phaseId?: string;
  step: PhaseStep;
  onStep: (step: PhaseStep) => void;
}

/** The form only once its project, team and phase are in; a refusal shows instead. */
function FormLoader({ projectId, phaseId, step, onStep }: FormLoaderProps) {
  const project = useQuery(projectQuery(projectId));
  const team = useQuery(teamOptionsQuery(projectId));
  const phase = useQuery({
    ...phaseQuery(projectId, phaseId ?? ""),
    ...TO_EDIT,
    enabled: Boolean(phaseId),
  });
  const failed = project.error ?? team.error ?? (phaseId ? phase.error : null);
  if (failed) return <LoadFailure error={failed} />;
  if (!project.data || !team.data || (phaseId && !phase.isFetchedAfterMount)) {
    return <Skeleton className="h-96 rounded-panel" />;
  }
  if (project.data.view !== "staff") return <LoadFailure status={403} />;
  const existing = phase.data?.view === "staff" ? phase.data : undefined;
  const allowed = phaseId ? existing?.can.edit : project.data.can.addPhase;
  if (!allowed) return <LoadFailure status={403} />;
  return (
    <PhaseForm
      project={project.data}
      people={team.data.people}
      phase={existing}
      step={step}
      onStep={onStep}
    />
  );
}
