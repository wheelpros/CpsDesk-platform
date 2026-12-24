import type { PhaseTeammate, StaffPhase } from "@cpsdesk/contracts";
import { useTranslation } from "react-i18next";
import { useSignedInUser } from "@/features/auth/use-session";
import { EstimateLine } from "@/shared/estimates/estimate-line";
import { OwnEstimate } from "@/shared/estimates/own-estimate";
import { AssignmentNote } from "@/shared/team/assignment-note";
import { ProgressPill } from "@/shared/team/progress-pill";
import { Avatar, AvatarFallback, AvatarImage, initialOf } from "@/shared/ui/avatar";
import { OwnNote } from "../own-note";
import { OwnStatusSelect } from "../own-status";
import { projectsApi } from "../projects-api";
import { useRefreshProjects } from "../use-refresh-projects";

/** How many are done, then each person with their progress; the viewer sets their own here. */
export function TeamPeople({ phase }: { phase: StaffPhase }) {
  const { t } = useTranslation();
  if (phase.teammates.length === 0) {
    return <p className="text-[13px] text-ink-muted">{t("projects.phasePage.noTeam")}</p>;
  }
  const done = phase.teammates.filter((person) => person.status === "done").length;
  return (
    <div className="grid gap-3">
      <p className="text-xs font-bold text-ink-muted tabular-nums">
        {t("workTeam.doneCount", { count: done, total: phase.teammates.length })}
      </p>
      <ul className="grid gap-2">
        {phase.teammates.map((person) => (
          <TeammateRow key={person.id} phase={phase} person={person} />
        ))}
      </ul>
    </div>
  );
}

function TeammateRow({ phase, person }: { phase: StaffPhase; person: PhaseTeammate }) {
  const { t } = useTranslation();
  const me = useSignedInUser();
  const refresh = useRefreshProjects();
  const mine = person.id === me.id && phase.can.setOwnStatus;
  return (
    <li className="grid gap-2 rounded-control bg-canvas px-3 py-2.5">
      <div className="flex items-center gap-2.5">
        <Avatar className="size-8">
          {person.photoUrl && <AvatarImage src={person.photoUrl} alt="" />}
          <AvatarFallback>{initialOf(person.name)}</AvatarFallback>
        </Avatar>
        <div className="grid min-w-0 flex-1">
          <bdi className="truncate text-[13px] font-bold">{person.name}</bdi>
          <span className="text-xs text-ink-muted">
            {person.active
              ? person.role && t(`roles.${person.role}`)
              : t("projects.phasePage.inactive")}
          </span>
        </div>
        {mine ? (
          <OwnStatusSelect projectId={phase.projectId} phaseId={phase.id} part={person} />
        ) : (
          <ProgressPill status={person.status} />
        )}
      </div>
      <AssignmentNote note={person.assignmentNote} />
      {mine ? (
        <OwnEstimate
          part={person}
          save={(minutes) => projectsApi.setMyEstimate(phase.projectId, phase.id, minutes)}
          refresh={refresh}
        />
      ) : (
        <EstimateLine {...person} />
      )}
      {mine ? (
        <OwnNote
          projectId={phase.projectId}
          phaseId={phase.id}
          note={person.workNote}
          name={person.name}
        />
      ) : (
        person.workNote && (
          <p className="text-[13px] whitespace-pre-line text-ink-muted">
            <bdi>{person.workNote}</bdi>
          </p>
        )
      )}
    </li>
  );
}
