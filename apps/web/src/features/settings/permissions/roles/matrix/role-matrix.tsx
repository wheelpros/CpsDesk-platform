import type { RolePermissions } from "@cpsdesk/contracts";
import { SearchX } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useIsPhone } from "@/shared/hooks/use-is-phone";
import { isolate } from "@/shared/lib/bidi";
import { EmptyState } from "@/shared/ui/empty-state";
import { groupByArea, permissionLabel, type PermissionGroup } from "../../permission-groups";
import type { RoleDraft } from "../role-draft";
import { matchingGroups } from "../../areas/matching-groups";
import { RoleList } from "./role-list";
import { RoleTable } from "./role-table";
import type { AreaFolding } from "../../areas/use-area-folding";

interface RoleMatrixProps {
  saved: RolePermissions;
  draft: RoleDraft;
  onDraft: (draft: RoleDraft) => void;
}

interface MatrixState {
  /** Typed in the card header's search. */
  query: string;
  folding: AreaFolding;
}

export interface MatrixViewProps extends RoleMatrixProps, MatrixState {
  groups: PermissionGroup<RolePermissions["rows"][number]>[];
}

/**
 * A switch per role and permission, under areas that fold shut so the page
 * stays short. A table on wide screens, one role at a time on a phone.
 */
export function RoleMatrix({ query, folding, ...props }: RoleMatrixProps & MatrixState) {
  const { t } = useTranslation();
  const isPhone = useIsPhone();
  const areas = groupByArea(props.saved.rows, { withDirector: false });
  const groups = matchingGroups(areas, query, (permission) => t(permissionLabel(permission)));
  const View = isPhone ? RoleList : RoleTable;

  return groups.length > 0 ? (
    <View {...props} groups={groups} folding={folding} query={query} />
  ) : (
    <EmptyState
      icon={SearchX}
      title={t("settings.permissions.noMatch", { query: isolate(query.trim()) })}
      body={t("settings.permissions.noMatchBody")}
    />
  );
}
