import type { UnassignedPhase } from "@cpsdesk/contracts";
import { Link } from "@tanstack/react-router";
import { TriangleAlert } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { isolate } from "@/shared/lib/bidi";
import { Button } from "@/shared/ui/button";

/** The phases under each project, in the order they came. */
function byProject(phases: readonly UnassignedPhase[]): UnassignedPhase[][] {
  const groups = new Map<string, UnassignedPhase[]>();
  for (const phase of phases) {
    groups.set(phase.projectId, [...(groups.get(phase.projectId) ?? []), phase]);
  }
  return [...groups.values()];
}

/**
 * Phases nobody is on can never complete, so the Director sees them first,
 * each with a way to its edit page to put people on it.
 */
export function NeedsAttention({ phases }: { phases: readonly UnassignedPhase[] }) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  if (!phases.length) return null;
  return (
    <section
      aria-labelledby="attention-title"
      className="mb-5.5 rounded-panel border border-warn/30 bg-warn-soft px-4 py-4 tablet:px-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="grid min-w-0 gap-0.5">
          <h2 id="attention-title" className="flex items-center gap-2 font-bold text-warn">
            <TriangleAlert className="size-4.5 shrink-0" aria-hidden />
            {t("dashboard.attention.title")}
          </h2>
          <p className="text-[13px] text-ink">
            {t("dashboard.attention.text", { count: phases.length })}
          </p>
        </div>
        <Button
          variant="secondary"
          size="sm"
          aria-expanded={open}
          aria-controls="attention-phases"
          onClick={() => setOpen(!open)}
        >
          {t(open ? "dashboard.attention.hide" : "dashboard.attention.show")}
        </Button>
      </div>
      <div
        id="attention-phases"
        hidden={!open}
        className="mt-3 grid items-start gap-2.5 tablet:grid-cols-[repeat(auto-fill,minmax(16rem,1fr))]"
      >
        {byProject(phases).map((group) => (
          <section key={group[0]!.projectId} className="rounded-xl bg-surface px-3.5 py-3">
            <h3 className="truncate text-[13px] font-bold">
              <bdi>{group[0]!.projectTitle}</bdi> · <bdi>{group[0]!.clientName}</bdi>
            </h3>
            <ul className="mt-1.5 grid">
              {group.map((phase) => (
                <li
                  key={phase.phaseId}
                  className="flex items-center justify-between gap-2 border-t border-line py-1.5 text-[13px] first:border-t-0"
                >
                  <span className="truncate">
                    <bdi>{phase.title}</bdi>
                  </span>
                  <Link
                    to="/projects/$id/phases/$phaseId/edit"
                    params={{ id: phase.projectId, phaseId: phase.phaseId }}
                    aria-label={t("dashboard.attention.assignLabel", {
                      title: isolate(phase.title),
                    })}
                    className="shrink-0 font-bold text-ink underline underline-offset-2"
                  >
                    {t("dashboard.attention.assign")}
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </section>
  );
}
