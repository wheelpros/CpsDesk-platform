import type { StaffPhase } from "@cpsdesk/contracts";
import { useTranslation } from "react-i18next";
import { FactTile } from "@/shared/ui/fact-tile";
import { useFormatDate } from "@/shared/lib/time/dates";
import { DoneBadge, VisibilityBadge } from "../project-labels";

/** The few things to know at a glance, as tiles across the top: two by two on a phone. */
export function FactsStrip({ phase }: { phase: StaffPhase }) {
  const { t } = useTranslation();
  const formatDate = useFormatDate();
  return (
    <dl className="grid grid-cols-2 gap-3 tablet:grid-cols-4">
      <FactTile label={t("projects.phasePage.facts.visibility")}>
        <VisibilityBadge visibility={phase.visibility} />
      </FactTile>
      <FactTile label={t("projects.phasePage.facts.progress")}>
        <DoneBadge done={phase.isComplete} />
      </FactTile>
      <FactTile label={t("projects.phaseForm.date")}>
        {phase.date ? (
          <span className="tabular-nums">
            {formatDate(phase.date)}
            {phase.time && (
              <>
                {" · "}
                <span dir="ltr">{phase.time}</span>
              </>
            )}
          </span>
        ) : (
          t("projects.phases.noDate")
        )}
      </FactTile>
      <FactTile label={t("projects.phaseForm.dueDate")}>
        {phase.dueDate ? formatDate(phase.dueDate) : "—"}
      </FactTile>
    </dl>
  );
}
