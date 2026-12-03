import type { PhaseTeammate, StaffPhase } from "@cpsdesk/contracts";
import { Lock } from "lucide-react";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { useSignedInUser } from "@/features/auth/use-session";
import { useFormatDate } from "@/shared/lib/dates";
import { Avatar, AvatarFallback, AvatarImage, initialOf } from "@/shared/ui/avatar";
import { FileList } from "@/shared/ui/file-list";
import { PictureGrid } from "@/shared/ui/lightbox";
import { OwnNote } from "../own-note";
import { OwnStatusSelect, StatusPill } from "../own-status";
import { PhaseNotes } from "./phase-notes";

/** What only the agency sees: how pressing it is, the notes, who works on it, and the team's files. */
export function PhaseTeamPart({ phase }: { phase: StaffPhase }) {
  const { t } = useTranslation();
  const formatDate = useFormatDate();
  const done = phase.teammates.filter((person) => person.status === "done").length;
  return (
    <section aria-labelledby="phase-team" className="grid gap-4 rounded-control bg-canvas p-3.5">
      <h3 id="phase-team" className="flex items-center gap-1.5 text-[13px] font-bold">
        <Lock className="size-3.5" aria-hidden />
        {t("projects.phasePage.teamOnly")}
      </h3>
      <dl className="grid grid-cols-2 gap-3 text-[13px] tablet:grid-cols-3">
        <Fact label={t("projects.phaseForm.priority")}>
          {t(`projects.priority.${phase.priority}`)}
        </Fact>
        <Fact label={t("projects.phaseForm.dueDate")}>
          {phase.dueDate ? formatDate(phase.dueDate) : "—"}
        </Fact>
        <Fact label={t("projects.phaseForm.people")}>
          <span className="tabular-nums">
            {t("projects.phaseForm.doneCount", { count: done, total: phase.teammates.length })}
          </span>
        </Fact>
      </dl>
      {phase.notes && (
        <div className="grid gap-1">
          <span className="text-[13px] text-ink-muted">{t("projects.phaseForm.notes")}</span>
          <PhaseNotes notes={phase.notes} />
        </div>
      )}
      <div className="grid gap-2">
        <span className="text-[13px] text-ink-muted">{t("projects.phaseForm.people")}</span>
        {phase.teammates.length === 0 ? (
          <p className="text-[13px] text-ink-muted">{t("projects.phasePage.noTeam")}</p>
        ) : (
          <ul className="grid gap-2">
            {phase.teammates.map((person) => (
              <TeammateRow key={person.id} phase={phase} person={person} />
            ))}
          </ul>
        )}
      </div>
      {phase.gallery.length > 0 && (
        <div className="grid gap-2">
          <span className="text-[13px] text-ink-muted">{t("projects.phaseForm.teamImages")}</span>
          <PictureGrid pictures={phase.gallery} label={t("projects.phaseForm.teamImages")} />
        </div>
      )}
      {phase.teamFiles.length > 0 && (
        <div className="grid gap-2">
          <span className="text-[13px] text-ink-muted">{t("projects.phaseForm.teamFiles")}</span>
          <FileList files={phase.teamFiles} empty="" />
        </div>
      )}
    </section>
  );
}

/** One person: the viewer sets their own status and note here, and both save at once. */
function TeammateRow({ phase, person }: { phase: StaffPhase; person: PhaseTeammate }) {
  const { t } = useTranslation();
  const me = useSignedInUser();
  const mine = person.id === me.id && phase.can.setOwnStatus;
  return (
    <li className="grid gap-2 rounded-control bg-surface px-3 py-2.5">
      <div className="flex flex-wrap items-center gap-2.5">
        <div className="flex min-w-0 flex-1 basis-40 items-center gap-2.5">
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
        </div>
        <span className="ms-auto shrink-0">
          {mine ? (
            <OwnStatusSelect
              projectId={phase.projectId}
              phaseId={phase.id}
              status={person.status}
            />
          ) : (
            <StatusPill status={person.status} />
          )}
        </span>
      </div>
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

function Fact({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="grid gap-0.5">
      <dt className="text-ink-muted">{label}</dt>
      <dd className="font-bold">{children}</dd>
    </div>
  );
}
