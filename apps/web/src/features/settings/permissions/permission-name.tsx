import type { Permission } from "@cpsdesk/permissions";
import { useTranslation } from "react-i18next";
import { Badge } from "@/shared/ui/badge";
import { permissionLabel } from "./permission-groups";

/** A permission's label, marked when it widens access to records or erases them. */
export function PermissionName({ permission, risky }: { permission: Permission; risky: boolean }) {
  const { t } = useTranslation();
  return (
    <span className="flex flex-wrap items-center gap-2">
      <span>{t(permissionLabel(permission))}</span>
      {risky && (
        <Badge variant="warn" size="sm">
          {t("settings.permissions.risky")}
        </Badge>
      )}
    </span>
  );
}
