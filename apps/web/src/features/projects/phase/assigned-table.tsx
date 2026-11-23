import type { PhaseTeammate, StaffPhase } from "@cpsdesk/contracts";
import { useTranslation } from "react-i18next";
import { useSignedInUser } from "@/features/auth/use-session";
import { useIsPhone } from "@/shared/hooks/use-is-phone";
import { Avatar, AvatarFallback, AvatarImage, initialOf } from "@/shared/ui/avatar";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/shared/ui/table";
import { OwnStatusSelect, StatusPill } from "../own-status";

/**
 * Who does what on the phase: a table on wide screens, one card per person
 * on a phone. The viewer sets their own status here; it saves at once.
 */
export function AssignedTable({ phase }: { phase: StaffPhase }) {
  const { t } = useTranslation();
  const isPhone = useIsPhone();
  if (!phase.teammates.length) {
    return (
      <p className="px-4 py-5 text-[13px] text-ink-muted tablet:px-6">
        {t("projects.phasePage.noTeam")}
      </p>
    );
  }
  const done = phase.teammates.filter((person) => person.status === "done").length;
  const summary = (
    <p className="text-xs text-ink-muted tabular-nums">
      {t("projects.phaseForm.doneCount", { count: done, total: phase.teammates.length })}
    </p>
  );
  if (isPhone) {
    return (
      <div className="grid gap-3 px-4 py-4">
        {summary}
        <ul className="grid gap-2.5">
          {phase.teammates.map((person) => (
            <li key={person.id} className="grid gap-2.5 rounded-xl border border-line p-3">
              <Person person={person} />
              {person.workNote && (
                <p className="text-[13px] text-ink-muted">
                  <bdi>{person.workNote}</bdi>
                </p>
              )}
              <Status phase={phase} person={person} wide />
            </li>
          ))}
        </ul>
      </div>
    );
  }
  return (
    <>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>{t("projects.phasePage.person")}</TableHead>
            <TableHead>{t("projects.phaseForm.workNote")}</TableHead>
            <TableHead>{t("projects.columns.status")}</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {phase.teammates.map((person) => (
            <TableRow key={person.id}>
              <TableCell>
                <Person person={person} />
              </TableCell>
              <TableCell className="text-ink-muted">
                {person.workNote ? <bdi>{person.workNote}</bdi> : "—"}
              </TableCell>
              <TableCell>
                <Status phase={phase} person={person} />
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
      <div className="border-t border-line px-6 py-3">{summary}</div>
    </>
  );
}

function Person({ person }: { person: PhaseTeammate }) {
  const { t } = useTranslation();
  return (
    <span className="flex items-center gap-2.5">
      <Avatar>
        {person.photoUrl && <AvatarImage src={person.photoUrl} alt="" />}
        <AvatarFallback>{initialOf(person.name)}</AvatarFallback>
      </Avatar>
      <span className="grid min-w-0">
        <span className="truncate font-bold">
          <bdi>{person.name}</bdi>
        </span>
        <span className="text-xs text-ink-muted">
          {person.active
            ? person.role && t(`roles.${person.role}`)
            : t("projects.phasePage.inactive")}
        </span>
      </span>
    </span>
  );
}

function Status({
  phase,
  person,
  wide,
}: {
  phase: StaffPhase;
  person: PhaseTeammate;
  wide?: boolean;
}) {
  const me = useSignedInUser();
  if (person.id !== me.id) return <StatusPill status={person.status} />;
  return (
    <OwnStatusSelect
      projectId={phase.projectId}
      phaseId={phase.id}
      status={person.status}
      wide={wide}
    />
  );
}
