import type { StaffPhase } from "@cpsdesk/contracts";
import { useTranslation } from "react-i18next";
import { useSignedInUser } from "@/features/auth/use-session";
import { Avatar, AvatarFallback, AvatarImage, initialOf } from "@/shared/ui/avatar";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/shared/ui/table";
import { OwnStatusSelect, StatusPill } from "../own-status";

/** Who does what on the phase. The viewer sets their own status here; it saves at once. */
export function AssignedTable({ phase }: { phase: StaffPhase }) {
  const { t } = useTranslation();
  const me = useSignedInUser();
  if (!phase.teammates.length) {
    return <p className="px-6 py-6 text-[13px] text-ink-muted">{t("projects.phasePage.noTeam")}</p>;
  }
  const done = phase.teammates.filter((person) => person.status === "done").length;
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
                <span className="flex items-center gap-2.5">
                  <Avatar>
                    {person.photoUrl && <AvatarImage src={person.photoUrl} alt="" />}
                    <AvatarFallback>{initialOf(person.name)}</AvatarFallback>
                  </Avatar>
                  <span className="grid">
                    <bdi className="font-bold">{person.name}</bdi>
                    <span className="text-xs text-ink-muted">
                      {person.active
                        ? person.role && t(`roles.${person.role}`)
                        : t("projects.phasePage.inactive")}
                    </span>
                  </span>
                </span>
              </TableCell>
              <TableCell className="text-ink-muted">
                {person.workNote ? <bdi>{person.workNote}</bdi> : "—"}
              </TableCell>
              <TableCell>
                {person.id === me.id ? (
                  <OwnStatusSelect
                    projectId={phase.projectId}
                    phaseId={phase.id}
                    status={person.status}
                  />
                ) : (
                  <StatusPill status={person.status} />
                )}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
      <p className="border-t border-line px-6 py-3 text-xs text-ink-muted tabular-nums">
        {t("projects.phaseForm.doneCount", { done, total: phase.teammates.length })}
      </p>
    </>
  );
}
