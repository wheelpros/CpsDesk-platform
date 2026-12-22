import { Link } from "@tanstack/react-router";
import type { StaffProject } from "@cpsdesk/contracts";
import { CircleCheck, Clock, Layers, Plus, Timer } from "lucide-react";
import { useTranslation } from "react-i18next";
import { EstimateTotal } from "@/shared/estimates/estimate-total";
import { buttonVariants } from "@/shared/ui/button";
import { PageHeader } from "@/shared/ui/page-header";
import { StatTiles } from "@/shared/ui/stat-tiles";
import { ProjectDetailsCard } from "./project-details-card";
import { ProjectPhases } from "./project-phases";

/** A project for staff, as the original project-details.html. */
export function StaffProjectView({ project }: { project: StaffProject }) {
  const { t } = useTranslation();
  return (
    <section>
      <PageHeader
        title={project.title}
        back={{ to: "/projects", label: t("projects.backToList") }}
        actions={
          project.can.addPhase && (
            <Link
              to="/projects/$id/phases/new"
              params={{ id: project.id }}
              className={buttonVariants()}
            >
              <Plus aria-hidden />
              {t("projects.phases.new")}
            </Link>
          )
        }
      />
      <StatTiles
        label={t("projects.phases.tiles")}
        tiles={[
          { label: t("projects.phases.total"), value: project.phaseCounts.total, icon: Layers },
          {
            label: t("projects.phases.completed"),
            value: project.phaseCounts.completed,
            icon: CircleCheck,
          },
          {
            label: t("projects.phases.inProgress"),
            value: project.phaseCounts.inProgress,
            icon: Timer,
          },
          {
            label: t("estimates.total"),
            value: <EstimateTotal {...project.estimate} />,
            icon: Clock,
          },
        ]}
      />
      <ProjectDetailsCard project={project} />
      <ProjectPhases project={project} />
    </section>
  );
}
