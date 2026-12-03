import type { ProjectBucket } from "@cpsdesk/contracts";
import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { Plus } from "lucide-react";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { useCan } from "@/features/auth/use-session";
import { useDebouncedValue } from "@/shared/hooks/use-debounced-value";
import { buttonVariants } from "@/shared/ui/button";
import { Card } from "@/shared/ui/card";
import { ListPager } from "@/shared/ui/list-pager";
import { PageHeader } from "@/shared/ui/page-header";
import { staffProjectPageQuery } from "../projects-queries";
import { LoadingRows } from "@/shared/ui/loading-rows";
import { ProjectTiles } from "../project-tiles";
import { ProjectFilters } from "./project-filters";
import { ProjectRows } from "./project-rows";
import { ProjectsEmpty } from "./projects-empty";

/** Project Management, as the original project-management.html: tiles, filters, the list. */
export function StaffProjectsPage() {
  const { t } = useTranslation();
  const can = useCan();
  const [typed, setTyped] = useState("");
  const [client, setClient] = useState<string | null>(null);
  const [status, setStatus] = useState<ProjectBucket | null>(null);
  const [page, setPage] = useState(1);
  const q = useDebouncedValue(typed.trim());
  useEffect(() => setPage(1), [q, client, status]);
  const projects = useQuery(staffProjectPageQuery({ page, q, client, status }));
  const filtered = Boolean(q || client || status);
  const clearFilters = () => {
    setTyped("");
    setClient(null);
    setStatus(null);
  };
  const newProject = can("projects.create") && (
    <Link to="/projects/new" className={buttonVariants()}>
      <Plus aria-hidden />
      {t("projects.new")}
    </Link>
  );

  return (
    <section>
      <PageHeader
        title={t("nav.projectManagement")}
        description={t("projects.subtitle")}
        actions={newProject}
      />
      {projects.isError && !projects.data ? (
        <p role="alert" className="rounded-panel bg-surface px-6 py-10 text-center text-danger">
          {t("errors.loadFailed")}
        </p>
      ) : (
        <>
          <ProjectTiles stats={projects.data?.stats} />
          <Card aria-labelledby="projects-list">
            <h2 id="projects-list" className="sr-only">
              {t("projects.list.title")}
            </h2>
            <ProjectFilters
              typed={typed}
              onSearch={setTyped}
              status={status}
              onStatus={setStatus}
              client={client}
              onClient={setClient}
            />
            <div aria-busy={projects.isFetching} aria-live="polite">
              {projects.isPending && <LoadingRows />}
              {projects.data && projects.data.items.length === 0 && (
                <ProjectsEmpty filtered={filtered} onClear={clearFilters} action={newProject} />
              )}
              {projects.data && projects.data.items.length > 0 && (
                <ProjectRows rows={projects.data.items} />
              )}
            </div>
            {projects.data && (
              <ListPager
                page={projects.data.page}
                pageSize={projects.data.pageSize}
                total={projects.data.total}
                onPage={setPage}
                label={t("projects.list.title")}
              />
            )}
          </Card>
        </>
      )}
    </section>
  );
}
