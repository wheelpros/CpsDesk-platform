import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Combobox } from "@/shared/ui/combobox";
import type { WorkInputs } from "./inputs/work-inputs";
import { PersonCard } from "./person-card";
import { TeamProgress } from "./team-progress";
import { newMember, type TeamMember } from "./team-member";

export interface TeamPerson {
  id: string;
  name: string;
  role: string | null;
}

export interface TeamFieldProps<Input extends string> {
  /** Who can be added; undefined while they load. */
  people: readonly TeamPerson[] | undefined;
  /** Who is on it as saved: they keep their name even once they can't be added any more. */
  saved?: readonly TeamPerson[];
  inputs: WorkInputs<Input>;
  value: TeamMember<Input>[];
  onChange: (value: TeamMember<Input>[]) => void;
  limit: number;
  /** A save is running. */
  pending: boolean;
  /** The viewer edits the rest, but not who works on it. */
  locked?: boolean;
  /** The viewer's own card also takes what only they fill in. */
  own: { userId: string; fields: ReactNode };
}

/** The Team step's people, the same for a phase and a post: a card each, and a picker to add more. */
export function TeamField<Input extends string>(props: TeamFieldProps<Input>) {
  const { people, saved, inputs, value, onChange, limit, pending, locked = false, own } = props;
  const { t } = useTranslation();
  const disabled = pending || locked;
  const isFull = value.length >= limit;
  const known = new Map([...(saved ?? []), ...(people ?? [])].map((person) => [person.id, person]));
  const options = (people ?? [])
    .filter((person) => !value.some((member) => member.userId === person.id))
    .map((person) => ({
      value: person.id,
      label: person.name,
      description: t(`roles.${person.role}`),
    }));
  const update = (userId: string, fields: Partial<TeamMember<Input>>) =>
    onChange(value.map((member) => (member.userId === userId ? { ...member, ...fields } : member)));
  const remove = (userId: string) => onChange(value.filter((member) => member.userId !== userId));

  return (
    <div className="grid gap-3.5">
      {value.length > 0 ? (
        <>
          <TeamProgress statuses={value.map((member) => member.status)} />
          <ul className="divide-y divide-line overflow-hidden rounded-xl border border-line">
            {value.map((member) => {
              const isOwn = member.userId === own.userId;
              return (
                <PersonCard
                  key={member.userId}
                  person={known.get(member.userId) ?? { name: "", role: null }}
                  member={member}
                  inputs={inputs}
                  onChange={(fields) => update(member.userId, fields)}
                  onRemove={() => remove(member.userId)}
                  disabled={disabled}
                  statusDisabled={isOwn ? pending : disabled}
                  own={isOwn && own.fields}
                />
              );
            })}
          </ul>
        </>
      ) : (
        <p className="rounded-xl border border-dashed border-field-line px-4 py-5 text-center text-[13px] text-ink-muted">
          {t("workTeam.nobody")}
        </p>
      )}
      <Combobox
        options={options}
        placeholder={t("workTeam.add")}
        label={t("workTeam.add")}
        searchPlaceholder={t("workTeam.search")}
        emptyText={t("workTeam.nobodyElse")}
        onSelect={(option) => onChange([...value, newMember<Input>(option.value)])}
        disabled={disabled || !people || isFull}
        className="tablet:w-64"
      />
      {isFull && <p className="text-xs text-ink-muted">{t("workTeam.full")}</p>}
    </div>
  );
}
