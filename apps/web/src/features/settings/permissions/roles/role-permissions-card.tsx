import { PERMISSION_AREAS } from "@cpsdesk/permissions";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useReportUnsaved } from "@/shared/hooks/use-report-unsaved";
import { Card, CardDescription, CardHeader, CardTitle } from "@/shared/ui/card";
import { LoadFailure } from "@/shared/ui/load-failure";
import { LoadingRows } from "@/shared/ui/loading-rows";
import { toast } from "@/shared/ui/sonner";
import { staffErrorMessage } from "../../staff/staff-errors";
import { PERMISSIONS_KEY, permissionsApi, rolePermissionsQuery } from "../permissions-api";
import { RiskyConfirm } from "../risky-confirm";
import { draftSwitches, riskyGrants, roleChanges, type RoleDraft } from "./role-draft";
import { PermissionSearch } from "../areas/permission-search";
import { RoleMatrix } from "./matrix/role-matrix";
import { useAreaFolding } from "../areas/use-area-folding";
import { SaveBar } from "../save-bar";

const ROLE_AREAS = PERMISSION_AREAS.filter((area) => area !== "director");

interface RolePermissionsCardProps {
  onUnsaved: (unsaved: boolean) => void;
}

export function RolePermissionsCard({ onUnsaved }: RolePermissionsCardProps) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const roles = useQuery(rolePermissionsQuery);
  const [draft, setDraft] = useState<RoleDraft>({});
  const [confirming, setConfirming] = useState(false);
  const [query, setQuery] = useState("");
  const folding = useAreaFolding(ROLE_AREAS, query.trim() !== "");
  const save = useMutation({
    mutationFn: () => permissionsApi.saveRoles(roleChanges(draft)),
    onSuccess: (next) => {
      queryClient.setQueryData(rolePermissionsQuery.queryKey, next);
      void queryClient.invalidateQueries({ queryKey: PERMISSIONS_KEY });
      setDraft({});
      setConfirming(false);
      toast.success(t("settings.permissions.rolesSaved"));
    },
    onError: () => setConfirming(false),
  });
  const risky = riskyGrants(draftSwitches(draft)).map((grant) => ({
    permission: grant.permission,
    who: t(`roles.${grant.role}`),
  }));
  const count = Object.keys(draft).length;
  useReportUnsaved(count > 0, onUnsaved);

  const submit = () => (risky.length > 0 ? setConfirming(true) : save.mutate());

  return (
    <Card aria-labelledby="settings-role-permissions">
      <CardHeader>
        <div>
          <CardTitle id="settings-role-permissions">
            {t("settings.permissions.rolesTitle")}
          </CardTitle>
          <CardDescription>{t("settings.permissions.rolesDescription")}</CardDescription>
        </div>
        <PermissionSearch
          query={query}
          onQuery={setQuery}
          allOpen={folding.allOpen}
          onToggleAll={folding.toggleAll}
        />
      </CardHeader>
      {roles.isPending && <LoadingRows rows={6} />}
      {roles.isError && <LoadFailure error={roles.error} onRetry={() => void roles.refetch()} />}
      {roles.data && (
        <RoleMatrix
          saved={roles.data}
          draft={draft}
          onDraft={setDraft}
          query={query}
          folding={folding}
        />
      )}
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
    </Card>
  );
}
