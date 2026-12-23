import { useTranslation } from "react-i18next";
import { Combobox } from "@/shared/ui/combobox";
import { PersonCard } from "./person-card";
import { TeamProgress } from "./team-progress";
import { newMember, type TeamMember } from "./team-member";

interface Person {
  id: string;
  name: string;
  role: string | null;
}

interface TeamFieldProps {
  /** Who can be added; undefined while they load. */
  people: readonly Person[] | undefined;
  /** Who is on it as saved: they keep their name even once they can't be added any more. */
  saved?: readonly Person[];
  value: TeamMember[];
  onChange: (value: TeamMember[]) => void;
  limit: number;
  disabled: boolean;
}

/** The Team step's people, the same for a phase and a post: a card each, and a picker to add more. */
export function TeamField({ people, saved, value, onChange, limit, disabled }: TeamFieldProps) {
  const { t } = useTranslation();
  const isFull = value.length >= limit;
  const known = new Map([...(saved ?? []), ...(people ?? [])].map((person) => [person.id, person]));
  const options = (people ?? [])
    .filter((person) => !value.some((member) => member.userId === person.id))
    .map((person) => ({
      value: person.id,
      label: person.name,
      description: t(`roles.${person.role}`),
    }));
  const update = (userId: string, fields: Partial<TeamMember>) =>
    onChange(value.map((member) => (member.userId === userId ? { ...member, ...fields } : member)));
  const remove = (userId: string) => onChange(value.filter((member) => member.userId !== userId));

  return (
    <div className="grid gap-3.5">
      {value.length > 0 ? (
        <>
          <TeamProgress statuses={value.map((member) => member.status)} />
          <ul className="divide-y divide-line overflow-hidden rounded-xl border border-line">
            {value.map((member) => (
              <PersonCard
                key={member.userId}
                person={known.get(member.userId) ?? { name: "", role: null }}
                member={member}
                onChange={(fields) => update(member.userId, fields)}
                onRemove={() => remove(member.userId)}
                disabled={disabled}
              />
            ))}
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
        onSelect={(option) => onChange([...value, newMember(option.value)])}
        disabled={disabled || !people || isFull}
        className="tablet:w-64"
      />
      {isFull && <p className="text-xs text-ink-muted">{t("workTeam.full")}</p>}
    </div>
  );
}
