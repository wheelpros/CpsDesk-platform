import type { AssignableStaffRole, RolePermissions } from "@cpsdesk/contracts";
import { useTranslation } from "react-i18next";
import { cn } from "@/shared/lib/cn";
import { Switch } from "@/shared/ui/switch";
import { permissionLabel } from "../permission-groups";
import { cellValue, savedCell, withSwitch, type RoleDraft } from "./role-draft";

interface RoleSwitchProps {
  saved: RolePermissions;
  draft: RoleDraft;
  onDraft: (draft: RoleDraft) => void;
  role: AssignableStaffRole;
  permission: string;
}

/** One role's switch for one permission, with a dot when the Director moved it off the default. */
export function RoleSwitch({ saved, draft, onDraft, role, permission }: RoleSwitchProps) {
  const { t } = useTranslation();
  const changed = savedCell(saved, role, permission)?.changed ?? false;
  const unsaved = `${role}|${permission}` in draft;
  return (
    <span className="inline-flex items-center gap-1.5">
      <Switch
        checked={cellValue(saved, draft, role, permission)}
        onCheckedChange={(allowed) =>
          onDraft(withSwitch(saved, draft, { role, permission, allowed }))
        }
        aria-label={t("settings.permissions.switchLabel", {
          role: t(`roles.${role}`),
          permission: t(permissionLabel(permission)),
        })}
        className={cn(unsaved && "ring-2 ring-accent/60 ring-offset-1 ring-offset-surface")}
      />
      <span
        className={cn("size-1.5 rounded-full", changed ? "bg-accent" : "bg-transparent")}
        title={changed ? t("settings.permissions.changedFromDefault") : undefined}
      >
        {changed && <span className="sr-only">{t("settings.permissions.changedFromDefault")}</span>}
      </span>
    </span>
  );
}
