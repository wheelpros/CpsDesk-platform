import type { ContractCounts, ContractsQuery } from "@cpsdesk/contracts";
import { FileCheck, FilePenLine, Hourglass, Signature, type LucideIcon } from "lucide-react";
import { useTranslation } from "react-i18next";
import { StatTiles } from "@/shared/ui/stat-tiles";

type Figure = keyof ContractCounts;

const TILES: readonly { figure: Figure; icon: LucideIcon; asksForAttention?: true }[] = [
  { figure: "waiting", icon: Signature, asksForAttention: true },
  { figure: "signed", icon: FileCheck },
  { figure: "ending", icon: Hourglass, asksForAttention: true },
  { figure: "draft", icon: FilePenLine },
];

interface ContractFiguresProps {
  counts: ContractCounts | undefined;
  chosen: ContractsQuery["status"];
  onChoose: (status: Figure | undefined) => void;
}

/** What stands where. Pressing a figure narrows the list to it, pressing it again undoes it. */
export function ContractFigures({ counts, chosen, onChoose }: ContractFiguresProps) {
  const { t } = useTranslation();
  return (
    <StatTiles
      label={t("contracts.figures.label")}
      tiles={TILES.map(({ figure, icon, asksForAttention }) => ({
        label: t(`contracts.figures.${figure}`),
        value: counts?.[figure] ?? "—",
        icon,
        tone: asksForAttention && counts?.[figure] ? "warn" : undefined,
        pressed: chosen === figure,
        onClick: () => onChoose(chosen === figure ? undefined : figure),
      }))}
    />
  );
}
