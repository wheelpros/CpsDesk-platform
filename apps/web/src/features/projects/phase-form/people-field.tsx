import type { AssignmentStatus, PhaseTeamOptions, StaffPhase } from "@cpsdesk/contracts";
import { useTranslation } from "react-i18next";
import { useSignedInUser } from "@/features/auth/use-session";
import { Combobox } from "@/shared/ui/combobox";
import type { PhaseFormValues } from "./phase-form-schema";
import { PersonRow, type RowPerson } from "./person-row";
import { ProgressHead } from "./progress-head";

type Teammate = PhaseFormValues["teammates"][number];

interface PeopleFieldProps {
  people: PhaseTeamOptions["people"];
  value: Teammate[];
  onChange: (value: Teammate[]) => void;
  /** The saved phase, for each person's status and note; none while the phase is new. */
  phase?: StaffPhase;
}

/**
 * Who works on the phase. Whoever edits the phase adds and removes people
 * (only the project's people, W-02); what each person does and how far they
 * are is theirs alone to set, so the signed-in person edits only their own row.
 */
export function PeopleField({ people, value, onChange, phase }: PeopleFieldProps) {
  const { t } = useTranslation();
  const me = useSignedInUser();
  const saved = new Map(phase?.teammates.map((person) => [person.id, person]));
  const rows: RowPerson[] = value.map(({ userId }) => {
    const savedPerson = saved.get(userId);
    const option = people.find((p) => p.id === userId);
    return {
      id: userId,
      name: option?.name ?? savedPerson?.name ?? "",
      role: option?.role ?? savedPerson?.role ?? null,
      photoUrl: savedPerson?.photoUrl ?? null,
      status: savedPerson?.status ?? ("todo" as AssignmentStatus),
      workNote: savedPerson?.workNote ?? null,
      isMe: userId === me.id,
      isSaved: Boolean(savedPerson),
    };
  });
  const options = people
    .filter((person) => !value.some((t) => t.userId === person.id))
    .map((person) => ({
      value: person.id,
      label: person.name,
      description: t(`roles.${person.role}`),
    }));
  const remove = (id: string) => onChange(value.filter((t) => t.userId !== id));

  return (
    <div className="grid gap-3.5">
      {rows.length > 0 ? (
        <>
          <ProgressHead statuses={rows.map((row) => row.status)} />
          <ul className="overflow-hidden rounded-xl border border-line">
            {rows.map((row) => (
              <PersonRow key={row.id} person={row} phase={phase} onRemove={() => remove(row.id)} />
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
        onSelect={(option) => onChange([...value, { userId: option.value }])}
        className="tablet:w-64"
      />
      <p className="text-xs text-ink-muted">{t("projects.phaseForm.peopleHint")}</p>
    </div>
  );
}
