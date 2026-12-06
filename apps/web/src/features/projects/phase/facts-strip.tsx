import type { StaffPhase } from "@cpsdesk/contracts";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { useFormatDate } from "@/shared/lib/time/dates";
import { DoneBadge, VisibilityBadge } from "../project-labels";

/** The few things to know at a glance, as tiles across the top: two by two on a phone. */
export function FactsStrip({ phase }: { phase: StaffPhase }) {
  const { t } = useTranslation();
  const formatDate = useFormatDate();
  return (
    <dl className="grid grid-cols-2 gap-3 tablet:grid-cols-4">
      <Tile label={t("projects.phasePage.facts.visibility")}>
        <VisibilityBadge visibility={phase.visibility} />
      </Tile>
      <Tile label={t("projects.phasePage.facts.progress")}>
        <DoneBadge done={phase.isComplete} />
      </Tile>
      <Tile label={t("projects.phaseForm.date")}>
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
      </Tile>
      <Tile label={t("projects.phaseForm.dueDate")}>
        {phase.dueDate ? formatDate(phase.dueDate) : "—"}
      </Tile>
    </dl>
  );
}

function Tile({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="grid content-start gap-1.5 rounded-panel bg-surface px-4 py-3 shadow-card dark:border dark:border-line dark:shadow-none">
      <dt className="text-xs text-ink-muted">{label}</dt>
      <dd className="text-[14px] font-bold">{children}</dd>
    </div>
  );
}
