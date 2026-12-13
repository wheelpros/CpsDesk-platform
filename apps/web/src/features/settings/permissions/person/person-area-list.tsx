import type { PersonPermissions } from "@cpsdesk/contracts";
import { SearchX } from "lucide-react";
import { useTranslation } from "react-i18next";
import { isolate } from "@/shared/lib/bidi";
import { EmptyState } from "@/shared/ui/empty-state";
import { AreaToggle } from "../areas/area-toggle";
import { HeldCount } from "../areas/held-count";
import { matchingGroups } from "../areas/matching-groups";
import type { AreaFolding } from "../areas/use-area-folding";
import { groupByArea, permissionLabel } from "../permission-groups";
import { personHasUnsaved, personHeldIn } from "./person-areas";
import type { PersonDraft } from "./person-draft";
import { PersonPermissionRow } from "./person-permission-row";

interface PersonAreaListProps {
  rows: PersonPermissions["rows"];
  draft: PersonDraft;
  onDraft: (draft: PersonDraft) => void;
  query: string;
  folding: AreaFolding;
}

/** Their permissions under areas that fold shut, each with how many they would hold. */
export function PersonAreaList({ rows, draft, onDraft, query, folding }: PersonAreaListProps) {
  const { t } = useTranslation();
  const groups = matchingGroups(groupByArea(rows, { withDirector: true }), query, (permission) =>
    t(permissionLabel(permission)),
  );
  if (groups.length === 0) {
    return (
      <EmptyState
        icon={SearchX}
        title={t("settings.permissions.noMatch", { query: isolate(query.trim()) })}
        body={t("settings.permissions.noMatchBody")}
      />
    );
  }
  return (
    <div className="divide-y divide-line px-4 tablet:px-6">
      {groups.map(({ area, rows: areaRows }) => {
        const held = personHeldIn(draft, areaRows);
        return (
          <section key={area} className="py-3">
            <div className="flex items-center justify-between gap-3">
              <AreaToggle
                area={area}
                open={folding.isOpen(area)}
                unsaved={personHasUnsaved(draft, areaRows)}
                onToggle={() => folding.toggle(area)}
              />
              <HeldCount
                held={held}
                total={areaRows.length}
                label={t("settings.permissions.personHeld", { held, total: areaRows.length })}
              />
            </div>
            {folding.isOpen(area) && (
              <ul className="divide-y divide-line ps-6">
                {areaRows.map((row) => (
                  <PersonPermissionRow
                    key={row.permission}
                    row={row}
                    draft={draft}
                    onDraft={onDraft}
                    query={query}
                  />
                ))}
              </ul>
            )}
          </section>
        );
      })}
    </div>
  );
}
