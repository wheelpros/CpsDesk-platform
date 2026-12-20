import {
  CONTENT_WORK_NOTE_MAX_LENGTH,
  CONTENT_TEAMMATE_LIMIT,
  type ContentTeamOptions,
  type StaffPost,
} from "@cpsdesk/contracts";
import { X } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "@/shared/ui/button";
import { Combobox } from "@/shared/ui/combobox";
import { isolate } from "@/shared/lib/bidi";
import { Textarea } from "@/shared/ui/textarea";
import { WorkStatusPill } from "../../../details/own-part/work-status-pill";
import type { PostFormValues } from "../../model/post-form-schema";

type Teammate = PostFormValues["teammates"][number];

interface PeoplePickerProps {
  people: ContentTeamOptions["people"] | undefined;
  post?: StaffPost;
  value: Teammate[];
  onChange: (value: Teammate[]) => void;
  disabled: boolean;
}

/** Who works on the post, from the client's team. Each person sets their own progress later. */
export function PeoplePicker({ people, post, value, onChange, disabled }: PeoplePickerProps) {
  const { t } = useTranslation();
  const full = value.length >= CONTENT_TEAMMATE_LIMIT;
  const saved = new Map(post?.teammates.map((person) => [person.id, person]));
  const rows = value.map(({ userId, assignmentNote, requireEstimate }) => {
    const option = people?.find((person) => person.id === userId);
    const savedPerson = saved.get(userId);
    return {
      id: userId,
      name: option?.name ?? savedPerson?.name ?? "",
      role: option?.role ?? savedPerson?.role ?? null,
      assignmentNote,
      requireEstimate,
      status: savedPerson?.status ?? "todo",
    };
  });
  const update = (id: string, fields: Partial<Teammate>) =>
    onChange(value.map((person) => (person.userId === id ? { ...person, ...fields } : person)));
  const options = (people ?? [])
    .filter((person) => !value.some((chosen) => chosen.userId === person.id))
    .map((person) => ({
      value: person.id,
      label: person.name,
      description: t(`roles.${person.role}`),
    }));

  return (
    <div className="grid gap-3.5">
      <span className="text-[13px] font-bold">{t("content.form.people")}</span>
      {rows.length > 0 ? (
        <ul className="divide-y divide-line overflow-hidden rounded-xl border border-line">
          {rows.map((row) => (
            <li key={row.id} className="grid gap-3 px-3.5 py-3">
              <div className="flex items-center gap-3">
                <div className="grid min-w-0 flex-1">
                  <bdi className="truncate text-[13px] font-bold">{row.name}</bdi>
                  {row.role && (
                    <span className="text-xs text-ink-muted">{t(`roles.${row.role}`)}</span>
                  )}
                </div>
                <WorkStatusPill status={row.status} />
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="size-8"
                  aria-label={t("content.form.removePerson", { name: isolate(row.name) })}
                  onClick={() => onChange(value.filter((person) => person.userId !== row.id))}
                  disabled={disabled}
                >
                  <X aria-hidden />
                </Button>
              </div>
              <Textarea
                dir="auto"
                rows={2}
                maxLength={CONTENT_WORK_NOTE_MAX_LENGTH}
                disabled={disabled}
                aria-label={t("content.form.assignmentNote") + " " + isolate(row.name)}
                placeholder={t("content.form.assignmentNote")}
                value={row.assignmentNote}
                onChange={(event) => update(row.id, { assignmentNote: event.target.value })}
              />
              <label className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={row.requireEstimate}
                  disabled={disabled}
                  onChange={(event) => update(row.id, { requireEstimate: event.target.checked })}
                />
                {t("content.form.requireEstimate")}
              </label>
            </li>
          ))}
        </ul>
      ) : (
        <p className="rounded-xl border border-dashed border-field-line px-4 py-5 text-center text-[13px] text-ink-muted">
          {t("content.form.noPeople")}
        </p>
      )}
      <Combobox
        options={options}
        placeholder={t("content.form.addPeople")}
        label={t("content.form.addPeople")}
        searchPlaceholder={t("content.form.searchPeople")}
        emptyText={t("content.form.noTeamOptions")}
        onSelect={(option) =>
          onChange([...value, { userId: option.value, assignmentNote: "", requireEstimate: false }])
        }
        disabled={disabled || !people || full}
        className="tablet:w-64"
      />
      {full && <p className="text-xs text-ink-muted">{t("content.form.tooManyPeople")}</p>}
    </div>
  );
}
