import type { Permission } from "@cpsdesk/permissions";
import { useTranslation } from "react-i18next";
import { Badge } from "@/shared/ui/badge";
import { permissionLabel } from "./permission-groups";

interface PermissionNameProps {
  permission: Permission;
  risky: boolean;
  /** Marked inside the label while searching. */
  query?: string;
}

/** A permission's label, marked when it widens access to records or erases them. */
export function PermissionName({ permission, risky, query = "" }: PermissionNameProps) {
  const { t } = useTranslation();
  return (
    <span className="flex flex-wrap items-center gap-2">
      <Highlighted text={t(permissionLabel(permission))} query={query.trim()} />
      {risky && (
        <Badge variant="warn" size="sm">
          {t("settings.permissions.risky")}
        </Badge>
      )}
    </span>
  );
}

function Highlighted({ text, query }: { text: string; query: string }) {
  const start = query ? text.toLocaleLowerCase().indexOf(query.toLocaleLowerCase()) : -1;
  if (start < 0) return <span>{text}</span>;
  const end = start + query.length;
  return (
    <span>
      {text.slice(0, start)}
      <mark className="rounded-sm bg-brand-soft text-ink">{text.slice(start, end)}</mark>
      {text.slice(end)}
    </span>
  );
}
