import {
  CONTENT_TEAMMATE_LIMIT,
  type ContentTeamOptions,
  type StaffPost,
} from "@cpsdesk/contracts";
import { X } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "@/shared/ui/button";
import { Combobox } from "@/shared/ui/combobox";
import { WorkStatusSelect } from "../../../details/work-status-select";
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
  const rows = value.map(({ userId, status }) => {
    const option = people?.find((person) => person.id === userId);
    const savedPerson = saved.get(userId);
    return {
      id: userId,
      name: option?.name ?? savedPerson?.name ?? "",
      role: option?.role ?? savedPerson?.role ?? null,
      status,
    };
  });
  const setStatus = (userId: string, status: Teammate["status"]) =>
    onChange(value.map((person) => (person.userId === userId ? { ...person, status } : person)));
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
            <li key={row.id} className="flex items-center gap-3 px-3.5 py-2.5">
              <div className="grid min-w-0 flex-1">
                <bdi className="truncate text-[13px] font-bold">{row.name}</bdi>
                {row.role && (
                  <span className="text-xs text-ink-muted">{t(`roles.${row.role}`)}</span>
                )}
              </div>
              <WorkStatusSelect
                value={row.status}
                onChange={(status) => setStatus(row.id, status)}
                label={t("content.form.statusOf", { name: row.name })}
                disabled={disabled}
              />
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="size-8"
                aria-label={t("content.form.removePerson", { name: row.name })}
                onClick={() => onChange(value.filter((person) => person.userId !== row.id))}
                disabled={disabled}
              >
                <X aria-hidden />
              </Button>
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
        onSelect={(option) => onChange([...value, { userId: option.value, status: "todo" }])}
        disabled={disabled || !people || full}
        className="tablet:w-64"
      />
      <p className="text-xs text-ink-muted">
        {t(full ? "content.form.tooManyPeople" : "content.form.peopleHint")}
      </p>
    </div>
  );
}
