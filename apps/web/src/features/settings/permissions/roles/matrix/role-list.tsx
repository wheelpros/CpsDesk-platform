import { ASSIGNABLE_STAFF_ROLES, type AssignableStaffRole } from "@cpsdesk/contracts";
import { isRisky, type Permission } from "@cpsdesk/permissions";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Segmented } from "@/shared/ui/segmented";
import { PermissionName } from "../../permission-name";
import { RoleSwitch } from "../role-switch";
import { AreaToggle } from "../../areas/area-toggle";
import { HeldCount } from "../../areas/held-count";
import { hasUnsaved, heldIn, roleHeld } from "./role-areas";
import type { MatrixViewProps } from "./role-matrix";

/** On a phone: one role at a time, each area a folding list of its switches. */
export function RoleList({ saved, draft, onDraft, groups, folding, query }: MatrixViewProps) {
  const { t } = useTranslation();
  const [role, setRole] = useState<AssignableStaffRole>("account_manager");
  return (
    <div className="grid gap-3 px-4 py-4">
      <Segmented
        label={t("settings.permissions.showRole")}
        value={role}
        options={ASSIGNABLE_STAFF_ROLES.map((value) => ({ value, label: t(`roles.${value}`) }))}
        onChange={setRole}
      />
      <div className="divide-y divide-line">
        {groups.map(({ area, rows }) => (
          <section key={area} className="py-2.5">
            <div className="flex items-center justify-between gap-3">
              <AreaToggle
                area={area}
                open={folding.isOpen(area)}
                unsaved={hasUnsaved(draft, rows)}
                onToggle={() => folding.toggle(area)}
              />
              <HeldCount {...roleHeld(t, role, heldIn(saved, draft, role, rows), rows.length)} />
            </div>
            {folding.isOpen(area) && (
              <ul className="divide-y divide-line ps-6">
                {rows.map(({ permission }) => (
                  <li
                    key={permission}
                    className="flex items-center justify-between gap-4 py-3 text-[13px]"
                  >
                    <PermissionName
                      permission={permission as Permission}
                      risky={isRisky(permission as Permission)}
                      query={query}
                    />
                    <RoleSwitch {...{ saved, draft, onDraft, role, permission }} />
                  </li>
                ))}
              </ul>
            )}
          </section>
        ))}
      </div>
    </div>
  );
}
