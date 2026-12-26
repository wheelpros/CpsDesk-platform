import type { StaffMember } from "@cpsdesk/contracts";
import { useTranslation } from "react-i18next";
import { useIsPhone } from "@/shared/hooks/use-is-phone";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/shared/ui/table";
import { StaffRowMenu } from "./actions/staff-row-menu";
import { StaffPerson } from "./staff-person";
import { LastSignIn, StaffStatus } from "./staff-status";

/** A table on wide screens; on a phone one card per person. */
export function StaffList({ people }: { people: readonly StaffMember[] }) {
  return useIsPhone() ? <StaffCards people={people} /> : <StaffTable people={people} />;
}

function StaffTable({ people }: { people: readonly StaffMember[] }) {
  const { t } = useTranslation();
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>{t("settings.staff.columns.person")}</TableHead>
          <TableHead>{t("settings.staff.columns.role")}</TableHead>
          <TableHead>{t("settings.staff.columns.department")}</TableHead>
          <TableHead>{t("settings.staff.columns.reportsTo")}</TableHead>
          <TableHead>{t("settings.staff.columns.status")}</TableHead>
          <TableHead>{t("settings.staff.columns.lastSignIn")}</TableHead>
          <TableHead>
            <span className="sr-only">{t("settings.staff.columns.actions")}</span>
          </TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {people.map((person) => (
          <TableRow key={person.id}>
            <TableCell>
              <StaffPerson person={person} />
            </TableCell>
            <TableCell>{t(`roles.${person.role}`)}</TableCell>
            <TableCell>{person.department ? <bdi>{person.department.name}</bdi> : "—"}</TableCell>
            <TableCell>{person.reportsTo ? <bdi>{person.reportsTo.name}</bdi> : "—"}</TableCell>
            <TableCell>
              <StaffStatus person={person} />
            </TableCell>
            <TableCell>
              <LastSignIn person={person} />
            </TableCell>
            <TableCell className="text-end">
              <StaffRowMenu person={person} />
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

function StaffCards({ people }: { people: readonly StaffMember[] }) {
  const { t } = useTranslation();
  return (
    <ul className="grid gap-2.5 px-4 py-4">
      {people.map((person) => (
        <li key={person.id} className="grid gap-3 rounded-xl border border-line p-3.5">
          <div className="flex items-start justify-between gap-3">
            <StaffPerson person={person} />
            <StaffRowMenu person={person} />
          </div>
          <dl className="grid grid-cols-2 gap-x-3 gap-y-2 text-[13px]">
            <Fact label={t("settings.staff.columns.role")}>{t(`roles.${person.role}`)}</Fact>
            <Fact label={t("settings.staff.columns.status")}>
              <StaffStatus person={person} />
            </Fact>
            <Fact label={t("settings.staff.columns.department")}>
              {person.department ? <bdi>{person.department.name}</bdi> : "—"}
            </Fact>
            <Fact label={t("settings.staff.columns.reportsTo")}>
              {person.reportsTo ? <bdi>{person.reportsTo.name}</bdi> : "—"}
            </Fact>
            <Fact label={t("settings.staff.columns.lastSignIn")}>
              <LastSignIn person={person} />
            </Fact>
          </dl>
        </li>
      ))}
    </ul>
  );
}

function Fact({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="grid gap-0.5">
      <dt className="text-xs text-ink-muted">{label}</dt>
      <dd>{children}</dd>
    </div>
  );
}
