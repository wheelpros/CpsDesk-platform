import { PHASE_TEAMMATE_LIMIT, type PhaseTeamOptions, type StaffPhase } from "@cpsdesk/contracts";
import { useTranslation } from "react-i18next";
import { useSignedInUser } from "@/features/auth/use-session";
import { Combobox } from "@/shared/ui/combobox";
import type { PhaseFormValues } from "../../../model/phase-form-schema";
import { PersonRow, type RowPerson } from "./person-row";
import { ProgressHead } from "./progress-head";

type Teammate = PhaseFormValues["teammates"][number];

interface PeopleFieldProps {
  people: PhaseTeamOptions["people"];
  value: Teammate[];
  onChange: (value: Teammate[]) => void;
  /** The saved phase, for each person's note; none while the phase is new. */
  phase?: StaffPhase;
  disabled: boolean;
}

/**
 * Who works on the phase, from the project's people, and how far each one
 * is. Whoever edits the phase sets the statuses; what each person does is
 * theirs to write, so only the signed-in person's own note is editable here.
 */
export function PeopleField({ people, value, onChange, phase, disabled }: PeopleFieldProps) {
  const { t } = useTranslation();
  const me = useSignedInUser();
  const full = value.length >= PHASE_TEAMMATE_LIMIT;
  const saved = new Map(phase?.teammates.map((person) => [person.id, person]));
  const rows: RowPerson[] = value.map(({ userId, status, requireEstimate }) => {
    const savedPerson = saved.get(userId);
    const option = people.find((person) => person.id === userId);
    return {
      id: userId,
      name: option?.name ?? savedPerson?.name ?? "",
      role: option?.role ?? savedPerson?.role ?? null,
      photoUrl: savedPerson?.photoUrl ?? null,
      status,
      requireEstimate,
      workNote: savedPerson?.workNote ?? null,
      isMe: userId === me.id,
      isSaved: Boolean(savedPerson),
    };
  });
  const options = people
    .filter((person) => !value.some((chosen) => chosen.userId === person.id))
    .map((person) => ({
      value: person.id,
      label: person.name,
      description: t(`roles.${person.role}`),
    }));
  const update = (userId: string, fields: Partial<Teammate>) =>
    onChange(value.map((person) => (person.userId === userId ? { ...person, ...fields } : person)));
  const remove = (userId: string) => onChange(value.filter((person) => person.userId !== userId));

  return (
    <div className="grid gap-3.5">
      {rows.length > 0 ? (
        <>
          <ProgressHead statuses={rows.map((row) => row.status)} />
          <ul className="overflow-hidden rounded-xl border border-line">
            {rows.map((row) => (
              <PersonRow
                key={row.id}
                person={row}
                phase={phase}
                onStatus={(status) => update(row.id, { status })}
                onRequireEstimate={(requireEstimate) => update(row.id, { requireEstimate })}
                onRemove={() => remove(row.id)}
                disabled={disabled}
              />
            ))}
          </ul>
        </>
      ) : (
        <p className="rounded-xl border border-dashed border-field-line px-4 py-5 text-center text-[13px] text-ink-muted">
          {t("projects.phaseForm.noPeople")}
        </p>
      )}
      <Combobox
        options={options}
        placeholder={t("projects.phaseForm.addPeople")}
        label={t("projects.phaseForm.addPeople")}
        searchPlaceholder={t("projects.form.searchPeople")}
        emptyText={t("projects.phaseForm.noTeamOptions")}
        onSelect={(option) =>
          onChange([...value, { userId: option.value, status: "todo", requireEstimate: false }])
        }
        disabled={disabled || full}
        className="tablet:w-64"
      />
      {full && <p className="text-xs text-ink-muted">{t("projects.phaseForm.tooManyPeople")}</p>}
    </div>
  );
}
