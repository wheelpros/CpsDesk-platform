import type { StaffPhase } from "@cpsdesk/contracts";
import { useTranslation } from "react-i18next";
import { summarizeEstimates } from "@/shared/estimates/estimate-duration";
import { EstimateTotal } from "@/shared/estimates/estimate-total";
import { ApprovalBadge } from "@/features/approvals/approval-badge";
import { cn } from "@/shared/lib/cn";
import { FactTile } from "@/shared/ui/fact-tile";
import { useFormatDate } from "@/shared/lib/time/dates";
import { DoneBadge, VisibilityBadge } from "../project-labels";

/** The few things to know at a glance, as tiles across the top: two by two on a phone. */
export function FactsStrip({ phase }: { phase: StaffPhase }) {
  const { t } = useTranslation();
  const formatDate = useFormatDate();
  const estimates = summarizeEstimates(phase.teammates);
  return (
    <dl
      className={cn(
        "grid grid-cols-2 gap-3",
        estimates.hasEstimates ? "tablet:grid-cols-5" : "tablet:grid-cols-4",
      )}
    >
      <FactTile label={t("projects.phasePage.facts.visibility")}>
        <span className="flex flex-wrap gap-1.5">
          <VisibilityBadge visibility={phase.visibility} />
          <ApprovalBadge approval={phase.approval} />
        </span>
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
      {estimates.hasEstimates && (
        <FactTile label={t("estimates.total")} className="max-tablet:col-span-2">
          <EstimateTotal minutes={estimates.total} missing={estimates.missing} />
        </FactTile>
      )}
    </dl>
  );
}
