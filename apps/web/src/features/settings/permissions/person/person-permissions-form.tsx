import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { LoadFailure } from "@/shared/ui/load-failure";
import { LoadingRows } from "@/shared/ui/loading-rows";
import { toast } from "@/shared/ui/sonner";
import { isolate } from "@/shared/lib/bidi";
import { staffErrorMessage } from "../../staff/staff-errors";
import { groupByArea } from "../permission-groups";
import { personPermissionsQuery, permissionsApi } from "../permissions-api";
import { allowedWith, personChanges, type PersonDraft } from "./person-draft";
import { PersonPermissionRow } from "./person-permission-row";
import { RiskyConfirm } from "../risky-confirm";
import { riskyGrants } from "../roles/role-draft";
import { SaveBar } from "../save-bar";

export function PersonPermissionsForm({ personId }: { personId: string }) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const person = useQuery(personPermissionsQuery(personId));
  const [draft, setDraft] = useState<PersonDraft>({});
  const [confirming, setConfirming] = useState(false);
  const save = useMutation({
    mutationFn: () => permissionsApi.savePerson(personId, personChanges(draft)),
    onSuccess: (next) => {
      queryClient.setQueryData(personPermissionsQuery(personId).queryKey, next);
      setDraft({});
      setConfirming(false);
      toast.success(t("settings.permissions.personSaved", { name: isolate(next.person.name) }));
    },
    onError: () => setConfirming(false),
  });

  if (person.isPending) return <LoadingRows rows={6} />;
  if (person.isError) return <LoadFailure error={person.error} />;

  const rows = person.data.rows;
  const risky = riskyGrants(
    rows
      .filter((row) => draft[row.permission])
      .map((row) => ({
        permission: row.permission,
        allowed: allowedWith(row, draft[row.permission]!),
      })),
  );
  const submit = () => (risky.length > 0 ? setConfirming(true) : save.mutate());

  return (
    <>
      <div className="grid gap-5 px-4 py-4 tablet:px-6">
        {groupByArea(rows, { withDirector: true }).map(({ area, rows: areaRows }) => (
          <section key={area} aria-labelledby={`person-area-${area}`} className="grid gap-1">
            <h3 id={`person-area-${area}`} className="text-xs font-bold text-ink-muted uppercase">
              {t(`settings.permissions.areas.${area}`)}
            </h3>
            <ul className="divide-y divide-line">
              {areaRows.map((row) => (
                <PersonPermissionRow
                  key={row.permission}
                  row={row}
                  draft={draft}
                  onDraft={setDraft}
                />
              ))}
            </ul>
          </section>
        ))}
      </div>
      <SaveBar
        count={Object.keys(draft).length}
        pending={save.isPending}
        onSave={submit}
        onDiscard={() => {
          setDraft({});
          save.reset();
        }}
        error={save.isError ? staffErrorMessage(save.error, t) : undefined}
      />
      <RiskyConfirm
        grants={confirming ? risky : []}
        pending={save.isPending}
        onConfirm={() => save.mutate()}
        onCancel={() => setConfirming(false)}
      />
    </>
  );
}
