import { useQuery } from "@tanstack/react-query";
import { useParams } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { useSignedInUser } from "@/features/auth/use-session";
import { PageHeader } from "@/shared/ui/page-header";
import { Skeleton } from "@/shared/ui/skeleton";
import { TO_EDIT } from "@/shared/lib/to-edit";
import { LoadFailure } from "@/shared/ui/load-failure";
import { projectFormOptionsQuery, projectQuery } from "../projects-queries";
import { ProjectForm } from "./project-form";

/** New project. Staff with projects.create only; the API refuses anyone else. */
export function NewProjectPage() {
  const { t } = useTranslation();
  return (
    <section>
      <PageHeader
        title={t("projects.form.newTitle")}
        description={t("projects.form.newSubtitle")}
        back={{ to: "/projects", label: t("projects.backToList") }}
      />
      <FormLoader />
    </section>
  );
}

export function EditProjectPage() {
  const { t } = useTranslation();
  const { id } = useParams({ from: "/app/projects/$id/edit" });
  return (
    <section>
      <PageHeader
        title={t("projects.form.editTitle")}
        description={t("projects.form.editSubtitle")}
        back={{ to: "/projects/$id", params: { id }, label: t("projects.backToProject") }}
      />
      <FormLoader projectId={id} />
    </section>
  );
}

/**
 * The form appears only once everything it needs has loaded. A refused or
 * failed load shows why, never a form that can't be saved.
 */
function FormLoader({ projectId }: { projectId?: string }) {
  const user = useSignedInUser();
  const options = useQuery({ ...projectFormOptionsQuery, enabled: user.kind === "staff" });
  const project = useQuery({
    ...projectQuery(projectId ?? ""),
    ...TO_EDIT,
    enabled: Boolean(projectId),
  });
  if (user.kind !== "staff") return <LoadFailure status={403} />;
  const failed = options.error ?? (projectId ? project.error : null);
  if (failed) return <LoadFailure error={failed} />;
  if (!options.data || (projectId && !project.isFetchedAfterMount)) {
    return <Skeleton className="h-96 rounded-panel" />;
  }
  const existing = project.data?.view === "staff" ? project.data : undefined;
  if (projectId && (!existing || !existing.can.edit)) return <LoadFailure status={403} />;
  return <ProjectForm options={options.data} project={existing} />;
}
