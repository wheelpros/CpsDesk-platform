import type { Phase, StaffPhase } from "@cpsdesk/contracts";
import { useQuery } from "@tanstack/react-query";
import { useNavigate, useParams, useSearch } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { hasOnlyOwnPart } from "@/features/work-form/own-part/may-open-form";
import { TO_EDIT } from "@/shared/lib/to-edit";
import { useFreshSteps } from "@/shared/ui/form-steps/use-fresh-steps";
import { PageHeader } from "@/shared/ui/page-header";
import { Skeleton } from "@/shared/ui/skeleton";
import { LoadFailure } from "@/shared/ui/load-failure";
import { phaseQuery, projectQuery, teamOptionsQuery } from "../projects-queries";
import { OwnPhaseForm } from "./own-part/own-phase-form";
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
  const phase = useQuery({ ...phaseQuery(id, phaseId), ...TO_EDIT });
  const loaded = phase.data?.view === "staff" ? phase.data : null;
  const title = loaded && hasOnlyOwnPart(loaded.can) && loaded.title;
  return (
    <section>
      <PageHeader
        title={t("projects.phaseForm.editTitle")}
        description={title ? <bdi>{title}</bdi> : t("projects.phaseForm.editSubtitle")}
        back={{
          to: "/projects/$id/phases/$phaseId",
          params: { id, phaseId },
          label: t("projects.phaseForm.backToPhase"),
        }}
      />
      {phase.isError ? (
        <LoadFailure error={phase.error} />
      ) : phase.isFetchedAfterMount ? (
        <EditPhase phase={phase.data} />
      ) : (
        <FormSkeleton />
      )}
    </section>
  );
}

/** The whole form for an editor, their own part of it for a teammate. */
function EditPhase({ phase }: { phase: Phase | undefined }) {
  const { step = "details" } = useSearch({ from: "/app/projects/$id/phases/$phaseId/edit" });
  const navigate = useNavigate();
  if (phase?.view !== "staff") return <LoadFailure status={403} />;
  if (hasOnlyOwnPart(phase.can)) return <OwnPhaseForm phase={phase} />;
  if (!phase.can.edit) return <LoadFailure status={403} />;
  const { projectId, id: phaseId } = phase;
  const onStep = (next: PhaseStep) =>
    void navigate({
      to: "/projects/$id/phases/$phaseId/edit",
      params: { id: projectId, phaseId },
      search: { step: next },
      replace: true,
    });
  return <FormLoader projectId={projectId} phase={phase} step={step} onStep={onStep} />;
}

interface FormLoaderProps {
  projectId: string;
  phase?: StaffPhase;
  step: PhaseStep;
  onStep: (step: PhaseStep) => void;
}

/** The form only once its project and team are in; a refusal shows instead. */
function FormLoader({ projectId, phase, step, onStep }: FormLoaderProps) {
  const project = useQuery(projectQuery(projectId));
  const team = useQuery(teamOptionsQuery(projectId));
  const failed = project.error ?? team.error;
  if (failed) return <LoadFailure error={failed} />;
  if (!project.data || !team.data) return <FormSkeleton />;
  if (project.data.view !== "staff") return <LoadFailure status={403} />;
  if (!phase && !project.data.can.addPhase) return <LoadFailure status={403} />;
  return (
    <PhaseForm
      project={project.data}
      people={team.data.people}
      phase={phase}
      step={step}
      onStep={onStep}
    />
  );
}

const FormSkeleton = () => <Skeleton className="h-96 rounded-panel" />;
