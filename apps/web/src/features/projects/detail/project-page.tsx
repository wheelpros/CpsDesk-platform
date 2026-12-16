import { useQuery } from "@tanstack/react-query";
import { useParams } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { PageHeader } from "@/shared/ui/page-header";
import { Skeleton } from "@/shared/ui/skeleton";
import { ClientProjectView } from "../client/client-project-view";
import { LoadFailure } from "@/shared/ui/load-failure";
import { projectQuery } from "../projects-queries";
import { StaffProjectView } from "./staff-project-view";

/** One address for both: the API answers each viewer in their own shape. */
export function ProjectPage() {
  const { t } = useTranslation();
  const { id } = useParams({ from: "/app/projects/$id" });
  const project = useQuery(projectQuery(id));

  if (project.data?.view === "staff") return <StaffProjectView project={project.data} />;
  if (project.data?.view === "client") return <ClientProjectView project={project.data} />;
  return (
    <section>
      <PageHeader
        title={t("projects.list.title")}
        back={{ to: "/projects", label: t("projects.backToList") }}
      />
      {project.isPending ? (
        <Skeleton className="h-64 rounded-panel" />
      ) : (
        <LoadFailure error={project.error} notFoundMessage={t("projects.notFound")} />
      )}
    </section>
  );
}
