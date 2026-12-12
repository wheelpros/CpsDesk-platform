import type { RolePermissions } from "@cpsdesk/contracts";
import { SearchX } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useIsPhone } from "@/shared/hooks/use-is-phone";
import { isolate } from "@/shared/lib/bidi";
import { EmptyState } from "@/shared/ui/empty-state";
import { groupByArea, permissionLabel, type PermissionGroup } from "../../permission-groups";
import type { RoleDraft } from "../role-draft";
import { PermissionSearch } from "./permission-search";
import { matchingGroups } from "./role-areas";
import { RoleList } from "./role-list";
import { RoleTable } from "./role-table";
import { useAreaFolding, type AreaFolding } from "./use-area-folding";

interface RoleMatrixProps {
  saved: RolePermissions;
  draft: RoleDraft;
  onDraft: (draft: RoleDraft) => void;
}

export interface MatrixViewProps extends RoleMatrixProps {
  groups: PermissionGroup<RolePermissions["rows"][number]>[];
  folding: AreaFolding;
  query: string;
}

/**
 * A switch per role and permission, under areas that fold shut so the page
 * stays short. A table on wide screens, one role at a time on a phone.
 */
export function RoleMatrix(props: RoleMatrixProps) {
  const { t } = useTranslation();
  const isPhone = useIsPhone();
  const [query, setQuery] = useState("");
  const areas = groupByArea(props.saved.rows, { withDirector: false });
  const groups = matchingGroups(areas, query, (permission) => t(permissionLabel(permission)));
  const folding = useAreaFolding(
    areas.map((group) => group.area),
    query.trim() !== "",
  );
  const View = isPhone ? RoleList : RoleTable;

  return (
    <>
      <PermissionSearch
        query={query}
        onQuery={setQuery}
        allOpen={folding.allOpen}
        onToggleAll={folding.toggleAll}
      />
      {groups.length > 0 ? (
        <View {...props} groups={groups} folding={folding} query={query} />
      ) : (
        <EmptyState
          icon={SearchX}
          title={t("settings.permissions.noMatch", { query: isolate(query.trim()) })}
          body={t("settings.permissions.noMatchBody")}
        />
      )}
    </>
  );
}
