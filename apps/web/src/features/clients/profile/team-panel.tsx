import { useQuery } from "@tanstack/react-query";
import { isolate } from "@/shared/lib/bidi";
import { X } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import type { ClientStaffMember, ClientStaffTeam } from "@cpsdesk/contracts";
import { errorMessage } from "@/shared/lib/error-message";
import { Card, CardDescription, CardHeader, CardTitle } from "@/shared/ui/card";
import { Combobox } from "@/shared/ui/combobox";
import { ConfirmDialog } from "@/shared/ui/confirm-dialog";
import { Skeleton } from "@/shared/ui/skeleton";
import { toast } from "@/shared/ui/sonner";
import { clientsApi } from "../clients-api";
import { clientStaffQuery } from "../clients-queries";
import { useClientMutation } from "./use-client-mutation";

type Column = ClientStaffTeam["columns"][number];
type Pick = { id: string; name: string };
type Replacement = { member: Pick; current: ClientStaffMember };

/**
 * The staff who work on the client, in three columns. Being on the team is
 * what shows the client to someone; which columns the viewer may change
 * follows their role, and the API says which. The account manager's column
 * holds one person, so choosing someone there asks before replacing them.
 */
export function TeamPanel({ clientId }: { clientId: string }) {
  const { t } = useTranslation();
  const team = useQuery(clientStaffQuery(clientId));
  const [leaving, setLeaving] = useState<ClientStaffMember | null>(null);
  const [replacing, setReplacing] = useState<Replacement | null>(null);
  const add = useClientMutation(
    (member: Pick) => clientsApi.addStaff(clientId, member.id),
    (_, member) => {
      const key = replacing ? "replaced" : "added";
      toast.success(t(`clientProfile.team.${key}`, { name: isolate(member.name) }));
      setReplacing(null);
    },
  );
  const choose = (column: Column, member: Pick) => {
    const current = column.single ? column.members[0] : undefined;
    if (current) setReplacing({ member, current });
    else add.mutate(member);
  };
  const remove = useClientMutation(
    (member: ClientStaffMember) => clientsApi.removeStaff(clientId, member.id),
    (_, member) => {
      toast.warning(t("clientProfile.team.removed", { name: isolate(member.name) }));
      setLeaving(null);
    },
  );

  return (
    <Card aria-labelledby="client-team" className="mb-5.5">
      <CardHeader>
        <div>
          <CardTitle id="client-team">{t("clientProfile.team.title")}</CardTitle>
          <CardDescription>{t("clientProfile.team.subtitle")}</CardDescription>
        </div>
      </CardHeader>
      {team.isPending && <Skeleton className="m-6 h-20" />}
      {team.isError && (
        <p role="alert" className="px-6 py-5 text-danger">
          {t("errors.loadFailed")}
        </p>
      )}
      {team.data && (
        <div className="grid tablet:grid-cols-3">
          {team.data.columns.map((column) => (
            <TeamColumn
              key={column.role}
              column={column}
              onAdd={(member) => choose(column, member)}
              onRemove={setLeaving}
            />
          ))}
        </div>
      )}
      {add.isError && !replacing && (
        <p role="alert" className="border-t border-line px-6 py-3 text-[13px] text-danger">
          {errorMessage(add.error, t)}
        </p>
      )}
      <ConfirmDialog
        open={leaving !== null}
        onOpenChange={(open) => {
          if (open) return;
          setLeaving(null);
          remove.reset();
        }}
        title={t("clientProfile.team.removeTitle")}
        description={t("clientProfile.team.removeBody", { name: isolate(leaving?.name ?? "") })}
        confirmLabel={t("clientProfile.people.remove")}
        cancelLabel={t("shared.cancel")}
        pending={remove.isPending}
        onConfirm={() => leaving && remove.mutate(leaving)}
      >
        {remove.isError && (
          <p role="alert" className="text-[13px] text-danger">
            {errorMessage(remove.error, t)}
          </p>
        )}
      </ConfirmDialog>
      <ConfirmDialog
        open={replacing !== null}
        onOpenChange={(open) => {
          if (open) return;
          setReplacing(null);
          add.reset();
        }}
        title={t("clientProfile.team.replaceTitle")}
        description={t("clientProfile.team.replaceBody", {
          name: isolate(replacing?.member.name ?? ""),
          current: isolate(replacing?.current.name ?? ""),
        })}
        confirmLabel={t("clientProfile.team.replace")}
        cancelLabel={t("shared.cancel")}
        pending={add.isPending}
        onConfirm={() => replacing && add.mutate(replacing.member)}
      >
        {add.isError && (
          <p role="alert" className="text-[13px] text-danger">
            {errorMessage(add.error, t)}
          </p>
        )}
      </ConfirmDialog>
    </Card>
  );
}

interface TeamColumnProps {
  column: Column;
  onAdd: (member: Pick) => void;
  onRemove: (member: ClientStaffMember) => void;
}

function TeamColumn({ column, onAdd, onRemove }: TeamColumnProps) {
  const { t } = useTranslation();
  const one = t(`clientProfile.team.one.${column.role}`);
  const headingId = `team-${column.role}`;
  return (
    <section
      aria-labelledby={headingId}
      className="border-t border-line px-4 py-4.5 first:border-t-0 tablet:border-t-0 tablet:border-s tablet:px-6 tablet:first:border-s-0"
    >
      <h3
        id={headingId}
        className="mb-3 text-xs font-bold tracking-[0.5px] text-ink-muted uppercase"
      >
        {t(`clientProfile.team.columns.${column.role}`)}
      </h3>
      {column.members.length === 0 ? (
        <p className="mb-2.5 text-xs text-ink-muted">
          {t("clientProfile.team.none", { role: one })}
        </p>
      ) : (
        <ul className="mb-2.5 flex flex-wrap gap-1.5">
          {column.members.map((member) => (
            <li
              key={member.id}
              className="inline-flex items-center gap-1.5 rounded-full bg-brand-soft py-1.25 ps-3 pe-1.5 text-xs font-bold data-fixed:pe-3"
              data-fixed={column.editable ? undefined : ""}
            >
              <bdi>{member.name}</bdi>
              {column.editable && (
                <button
                  type="button"
                  onClick={() => onRemove(member)}
                  aria-label={t("clientProfile.team.removeNamed", { name: member.name })}
                  className="grid size-5 place-items-center rounded-full bg-surface text-ink hover:bg-nav-hover"
                >
                  <X className="size-3" aria-hidden />
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
      {column.editable && (
        <Combobox
          placeholder={t(
            column.single && column.members.length
              ? "clientProfile.team.change"
              : "clientProfile.team.add",
            { role: one },
          )}
          searchPlaceholder={t("clientProfile.team.search")}
          emptyText={t("clientProfile.team.noOneLeft")}
          options={column.candidates.map((c) => ({ value: c.id, label: c.name }))}
          onSelect={(option) => onAdd({ id: option.value, name: option.label })}
        />
      )}
    </section>
  );
}
