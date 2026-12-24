import type { StaffMember, StaffRoleChange } from "@cpsdesk/contracts";
import { useId } from "react";
import { useTranslation } from "react-i18next";
import { isolate } from "@/shared/lib/bidi";
import { formatList } from "@/shared/lib/lists";
import { Checkbox } from "@/shared/ui/checkbox";
import { ChoiceCards } from "@/shared/ui/choice-cards";
import { FormAlert } from "@/shared/ui/form-alert";
import { LoadingRows } from "@/shared/ui/loading-rows";
import { permissionLabel } from "../../../permissions/permission-groups";
import { RetryNotice } from "../../retry-notice";
import type { RoleChange } from "./use-role-change";

interface RoleChangePanelProps {
  person: StaffMember;
  change: RoleChange;
}

/** Under the role: which clients it touches, and which permissions come and go. */
export function RoleChangePanel({ person, change }: RoleChangePanelProps) {
  const { t, i18n } = useTranslation();
  const { preview } = change;
  if (preview.isPending) return <LoadingRows rows={2} />;
  if (preview.isError)
    return <RetryNotice message={t("settings.staffChanges.roleChange.failed")} query={preview} />;

  const { clients, conflicts, leftWithout, gains, loses, exceptions } = preview.data;
  const names = leftWithout.map((client) => isolate(client.name));
  return (
    <section
      aria-live="polite"
      className="grid gap-3 rounded-xl border border-line p-3.5 text-[13px]"
    >
      <h3 className="font-bold">{t("settings.staffChanges.roleChange.title")}</h3>
      {clients.length > 0 && (
        <p>{t("settings.staffChanges.roleChange.clients", { count: clients.length })}</p>
      )}
      {conflicts.map(({ client, manager }) => (
        <ChoiceCards
          key={client.id}
          legend={t("settings.staffChanges.roleChange.conflict", { client: isolate(client.name) })}
          value={change.keeps[client.id] ?? null}
          onChange={(keep) => change.keep(client.id, keep)}
          choices={[
            { value: "current", label: isolate(manager.name) },
            { value: "new", label: isolate(person.name) },
          ]}
        />
      ))}
      {change.missingChoice && (
        <FormAlert variant="inline">{t("settings.staffChanges.roleChange.chooseFirst")}</FormAlert>
      )}
      {names.length > 0 && (
        <p>
          {t("settings.staffChanges.roleChange.leftWithout", {
            clients: formatList(names, i18n.language),
          })}
        </p>
      )}
      <PermissionList title={t("settings.staffChanges.roleChange.gains")} permissions={gains} />
      <PermissionList title={t("settings.staffChanges.roleChange.loses")} permissions={loses} />
      {exceptions.length > 0 && <Exceptions exceptions={exceptions} change={change} />}
    </section>
  );
}

function PermissionList({ title, permissions }: { title: string; permissions: string[] }) {
  const { t } = useTranslation();
  if (permissions.length === 0) return null;
  return (
    <div>
      <h4 className="font-semibold">{title}</h4>
      <ul className="mt-1 grid list-disc gap-0.5 ps-5 text-ink-muted">
        {permissions.map((permission) => (
          <li key={permission}>{t(permissionLabel(permission))}</li>
        ))}
      </ul>
    </div>
  );
}

interface ExceptionsProps {
  exceptions: StaffRoleChange["exceptions"];
  change: RoleChange;
}

/** What was allowed or denied for them alone, which a new role doesn't touch. */
function Exceptions({ exceptions, change }: ExceptionsProps) {
  const { t } = useTranslation();
  const id = useId();
  return (
    <div className="grid gap-2">
      <p>{t("settings.staffChanges.roleChange.exceptions", { count: exceptions.length })}</p>
      <ul className="grid list-disc gap-0.5 ps-5 text-ink-muted">
        {exceptions.map(({ permission, allowed }) => (
          <li key={permission}>
            {t(permissionLabel(permission))}
            {": "}
            {t(allowed ? "tracking.permission.allowed" : "tracking.permission.denied")}
          </li>
        ))}
      </ul>
      <div className="flex items-start gap-2.5">
        <Checkbox
          id={id}
          checked={change.clearExceptions}
          onCheckedChange={(checked) => change.setClearExceptions(checked === true)}
        />
        <label htmlFor={id} className="cursor-pointer font-semibold">
          {t("settings.staffChanges.roleChange.clear")}
        </label>
      </div>
    </div>
  );
}
