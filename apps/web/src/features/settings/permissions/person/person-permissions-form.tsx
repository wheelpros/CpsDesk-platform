import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useReportUnsaved } from "@/shared/hooks/use-report-unsaved";
import { LoadFailure } from "@/shared/ui/load-failure";
import { LoadingRows } from "@/shared/ui/loading-rows";
import { toast } from "@/shared/ui/sonner";
import { isolate } from "@/shared/lib/bidi";
import { staffErrorMessage } from "../../staff/staff-errors";
import type { AreaFolding } from "../areas/use-area-folding";
import { personPermissionsQuery, permissionsApi } from "../permissions-api";
import { allowedWith, personChanges, type PersonDraft } from "./person-draft";
import { PersonAreaList } from "./person-area-list";
import { RiskyConfirm } from "../risky-confirm";
import { riskyGrants } from "../roles/role-draft";
import { SaveBar } from "../save-bar";

interface PersonPermissionsFormProps {
  personId: string;
  query: string;
  folding: AreaFolding;
  onUnsaved: (unsaved: boolean) => void;
}

export function PersonPermissionsForm({
  personId,
  query,
  folding,
  onUnsaved,
}: PersonPermissionsFormProps) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const person = useQuery(personPermissionsQuery(personId));
  const [draft, setDraft] = useState<PersonDraft>({});
  const [confirming, setConfirming] = useState(false);
  const count = Object.keys(draft).length;
  useReportUnsaved(count > 0, onUnsaved);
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
  if (person.isError)
    return <LoadFailure error={person.error} onRetry={() => void person.refetch()} />;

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
      <PersonAreaList
        rows={rows}
        draft={draft}
        onDraft={setDraft}
        query={query}
        folding={folding}
      />
      <SaveBar
        count={count}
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
