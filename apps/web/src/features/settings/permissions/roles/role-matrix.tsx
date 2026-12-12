import {
  ASSIGNABLE_STAFF_ROLES,
  type AssignableStaffRole,
  type RolePermissions,
} from "@cpsdesk/contracts";
import { isRisky, type Permission } from "@cpsdesk/permissions";
import { Fragment, useState } from "react";
import { useTranslation } from "react-i18next";
import { useIsPhone } from "@/shared/hooks/use-is-phone";
import { Segmented } from "@/shared/ui/segmented";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/shared/ui/table";
import { groupByArea } from "../permission-groups";
import { PermissionName } from "../permission-name";
import { RoleSwitch } from "./role-switch";
import type { RoleDraft } from "./role-draft";

interface RoleMatrixProps {
  saved: RolePermissions;
  draft: RoleDraft;
  onDraft: (draft: RoleDraft) => void;
}

/** A switch per role and permission: a table on wide screens, one role at a time on a phone. */
export function RoleMatrix(props: RoleMatrixProps) {
  return useIsPhone() ? <OneRole {...props} /> : <AllRoles {...props} />;
}

function AllRoles({ saved, draft, onDraft }: RoleMatrixProps) {
  const { t } = useTranslation();
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>{t("settings.permissions.permission")}</TableHead>
          {ASSIGNABLE_STAFF_ROLES.map((role) => (
            <TableHead key={role} className="w-36 text-center">
              {t(`roles.${role}`)}
            </TableHead>
          ))}
        </TableRow>
      </TableHeader>
      <TableBody>
        {groupByArea(saved.rows, { withDirector: false }).map(({ area, rows }) => (
          <Fragment key={area}>
            <TableRow className="bg-canvas hover:bg-canvas">
              <TableHead scope="colgroup" colSpan={4} className="text-xs uppercase">
                {t(`settings.permissions.areas.${area}`)}
              </TableHead>
            </TableRow>
            {rows.map(({ permission }) => (
              <TableRow key={permission}>
                <TableCell>
                  <PermissionName
                    permission={permission as Permission}
                    risky={isRisky(permission as Permission)}
                  />
                </TableCell>
                {ASSIGNABLE_STAFF_ROLES.map((role) => (
                  <TableCell key={role} className="text-center">
                    <RoleSwitch {...{ saved, draft, onDraft, role, permission }} />
                  </TableCell>
                ))}
              </TableRow>
            ))}
          </Fragment>
        ))}
      </TableBody>
    </Table>
  );
}

function OneRole({ saved, draft, onDraft }: RoleMatrixProps) {
  const { t } = useTranslation();
  const [role, setRole] = useState<AssignableStaffRole>("account_manager");
  return (
    <div className="grid gap-4 px-4 py-4">
      <Segmented
        label={t("settings.permissions.showRole")}
        value={role}
        options={ASSIGNABLE_STAFF_ROLES.map((value) => ({ value, label: t(`roles.${value}`) }))}
        onChange={setRole}
      />
      {groupByArea(saved.rows, { withDirector: false }).map(({ area, rows }) => (
        <section key={area} aria-labelledby={`area-${area}`} className="grid gap-1">
          <h3 id={`area-${area}`} className="text-xs font-bold text-ink-muted uppercase">
            {t(`settings.permissions.areas.${area}`)}
          </h3>
          <ul className="divide-y divide-line">
            {rows.map(({ permission }) => (
              <li key={permission} className="flex items-center justify-between gap-4 py-3">
                <PermissionName
                  permission={permission as Permission}
                  risky={isRisky(permission as Permission)}
                />
                <RoleSwitch {...{ saved, draft, onDraft, role, permission }} />
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
