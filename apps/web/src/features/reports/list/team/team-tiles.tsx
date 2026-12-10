import type { TeamReportsPage } from "@cpsdesk/contracts";
import { CircleAlert, Clock, Pencil, Undo2 } from "lucide-react";
import { useTranslation } from "react-i18next";
import { StatTiles } from "@/shared/ui/stat-tiles";
import type { ReportsSearch } from "../reports-search";

const TILES = [
  { status: "review", label: "reports.stage.review", icon: CircleAlert },
  { status: "changes", label: "reports.stage.changes", icon: Undo2 },
  { status: "unsent", label: "reports.statusFilter.unsent", icon: Pencil },
  { status: "overdue", label: "reports.statusFilter.overdue", icon: Clock },
] as const;

interface TeamTilesProps {
  counts: TeamReportsPage["counts"] | undefined;
  status: ReportsSearch["status"];
  onStatus: (status: ReportsSearch["status"]) => void;
}

/** How many reports stand where; a tile filters the list to them, and pressed again shows all. */
export function TeamTiles({ counts, status, onStatus }: TeamTilesProps) {
  const { t } = useTranslation();
  return (
    <StatTiles
      label={t("reports.tiles.label")}
      tiles={TILES.map((tile) => ({
        label: t(tile.label),
        value: counts?.[tile.status] ?? "—",
        icon: tile.icon,
        tone: tile.status === "review" && counts?.review ? "warn" : undefined,
        pressed: status === tile.status,
        onClick: () => onStatus(status === tile.status ? undefined : tile.status),
      }))}
    />
  );
}
