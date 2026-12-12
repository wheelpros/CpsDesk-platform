import { ASSIGNABLE_STAFF_ROLES } from "@cpsdesk/contracts";
import { isRisky, type Permission } from "@cpsdesk/permissions";
import { useTranslation } from "react-i18next";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/shared/ui/table";
import { PermissionName } from "../../permission-name";
import { RoleSwitch } from "../role-switch";
import { AreaToggle } from "./area-toggle";
import { HeldCount } from "./held-count";
import { hasUnsaved, heldIn } from "./role-areas";
import type { MatrixViewProps } from "./role-matrix";

/** Every role side by side; each area is a header row that opens its permissions. */
export function RoleTable({ saved, draft, onDraft, groups, folding, query }: MatrixViewProps) {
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
      {groups.map(({ area, rows }) => {
        const open = folding.isOpen(area);
        return (
          <TableBody key={area}>
            <TableRow className="bg-canvas/60 hover:bg-canvas">
              <TableCell className="py-2.5">
                <AreaToggle
                  area={area}
                  open={open}
                  unsaved={hasUnsaved(draft, rows)}
                  onToggle={() => folding.toggle(area)}
                />
              </TableCell>
              {ASSIGNABLE_STAFF_ROLES.map((role) => (
                <TableCell key={role} className="py-2.5 text-center">
                  <HeldCount
                    role={role}
                    held={heldIn(saved, draft, role, rows)}
                    total={rows.length}
                  />
                </TableCell>
              ))}
            </TableRow>
            {open &&
              rows.map(({ permission }) => (
                <TableRow key={permission}>
                  <TableCell className="ps-12">
                    <PermissionName
                      permission={permission as Permission}
                      risky={isRisky(permission as Permission)}
                      query={query}
                    />
                  </TableCell>
                  {ASSIGNABLE_STAFF_ROLES.map((role) => (
                    <TableCell key={role} className="text-center">
                      <RoleSwitch {...{ saved, draft, onDraft, role, permission }} />
                    </TableCell>
                  ))}
                </TableRow>
              ))}
          </TableBody>
        );
      })}
    </Table>
  );
}
