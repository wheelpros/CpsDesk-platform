import { X } from "lucide-react";
import { useTranslation } from "react-i18next";
import type { ClientStaffMember, ClientStaffTeam } from "@cpsdesk/contracts";
import { isolate } from "@/shared/lib/bidi";
import { Badge } from "@/shared/ui/badge";
import { Combobox } from "@/shared/ui/combobox";

export type TeamColumnData = ClientStaffTeam["columns"][number];
export type StaffCandidate = TeamColumnData["candidates"][number];

interface TeamColumnProps {
  column: TeamColumnData;
  onAdd: (candidate: StaffCandidate) => void;
  onRemove: (member: ClientStaffMember) => void;
}

export function TeamColumn({ column, onAdd, onRemove }: TeamColumnProps) {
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
              {!member.active && (
                <Badge variant="warn" size="sm">
                  {t("clientProfile.team.deactivated")}
                </Badge>
              )}
              {column.editable && (
                <button
                  type="button"
                  onClick={() => onRemove(member)}
                  aria-label={t("clientProfile.team.removeNamed", { name: isolate(member.name) })}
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
