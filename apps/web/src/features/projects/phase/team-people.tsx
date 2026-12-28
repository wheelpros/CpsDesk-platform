import type { StaffPhase } from "@cpsdesk/contracts";
import { useTranslation } from "react-i18next";
import { MemberRow } from "@/shared/team/member/member-row";

/** How many are done, then each person with their progress, estimate and note. */
export function TeamPeople({ phase }: { phase: StaffPhase }) {
  const { t } = useTranslation();
  if (phase.teammates.length === 0) {
    return <p className="text-[13px] text-ink-muted">{t("projects.phasePage.noTeam")}</p>;
  }
  const done = phase.teammates.filter((person) => person.status === "done").length;
  const roleOf = ({ active, role }: StaffPhase["teammates"][number]) => {
    if (!active) return t("projects.phasePage.inactive");
    return role && t(`roles.${role}`);
  };
  return (
    <div className="grid gap-3">
      <p className="text-xs font-bold text-ink-muted tabular-nums">
        {t("workTeam.doneCount", { count: done, total: phase.teammates.length })}
      </p>
      <ul className="grid gap-2">
        {phase.teammates.map((person) => (
          <MemberRow key={person.id} member={person} role={roleOf(person)} />
        ))}
      </ul>
    </div>
  );
}
