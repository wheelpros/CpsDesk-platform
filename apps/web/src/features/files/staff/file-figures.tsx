import type { LibraryStatus, LibraryStatusCounts } from "@cpsdesk/contracts";
import { FolderInput, Lock, Share2, Users, type LucideIcon } from "lucide-react";
import { useTranslation } from "react-i18next";
import { StatTiles } from "@/shared/ui/stat-tiles";

const TILES: readonly { status: LibraryStatus; icon: LucideIcon }[] = [
  { status: "clients", icon: Share2 },
  { status: "team", icon: Users },
  { status: "private", icon: Lock },
  { status: "from_team", icon: FolderInput },
];

interface FileFiguresProps {
  counts: LibraryStatusCounts | undefined;
  chosen: LibraryStatus | null;
  onChoose: (status: LibraryStatus | null) => void;
}

/** How many files there are of each status. Pressing one narrows the list, pressing it again undoes it. */
export function FileFigures({ counts, chosen, onChoose }: FileFiguresProps) {
  const { t } = useTranslation();
  return (
    <StatTiles
      label={t("files.figures")}
      tiles={TILES.map(({ status, icon }) => ({
        label: t(`files.status.${status}`),
        value: counts?.[status] ?? "—",
        icon,
        pressed: chosen === status,
        onClick: () => onChoose(chosen === status ? null : status),
      }))}
    />
  );
}
