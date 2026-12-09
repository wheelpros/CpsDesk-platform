import type { ProjectStats } from "@cpsdesk/contracts";
import { CalendarClock, CircleCheck, FolderKanban, Timer } from "lucide-react";
import { useTranslation } from "react-i18next";
import { StatTiles } from "@/shared/ui/stat-tiles";

/** How many projects there are, and where they stand. */
export function ProjectTiles({ stats }: { stats: ProjectStats | undefined }) {
  const { t } = useTranslation();
  return (
    <StatTiles
      label={t("projects.tiles.label")}
      tiles={[
        { label: t("projects.tiles.total"), value: stats?.total ?? "—", icon: FolderKanban },
        { label: t("projects.tiles.active"), value: stats?.active ?? "—", icon: Timer },
        {
          label: t("projects.tiles.completed"),
          value: stats?.completed ?? "—",
          icon: CircleCheck,
        },
        {
          label: t("projects.tiles.upcoming"),
          value: stats?.upcoming ?? "—",
          icon: CalendarClock,
        },
      ]}
    />
  );
}
