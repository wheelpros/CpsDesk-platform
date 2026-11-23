import type { PhaseTeamOptions, StaffPhase } from "@cpsdesk/contracts";
import { X } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useSignedInUser } from "@/features/auth/use-session";
import { Avatar, AvatarFallback, AvatarImage, initialOf } from "@/shared/ui/avatar";
import { MultiCombobox } from "@/shared/ui/multi-combobox";
import { Textarea } from "@/shared/ui/textarea";
import { OwnStatusSelect, StatusPill } from "../own-status";
import type { PhaseFormValues } from "./phase-form-schema";

type Teammate = PhaseFormValues["teammates"][number];

interface TeammatesFieldProps {
  people: PhaseTeamOptions["people"];
  value: Teammate[];
  onChange: (value: Teammate[]) => void;
  /** The saved phase, for each person's status; none while the phase is new. */
  phase?: StaffPhase;
}

/**
 * Who works on the phase, and what each one does. The list offers only the
 * project's people (W-02). Each person's status is theirs: the viewer sets
 * their own here, everyone else's is shown.
 */
export function TeammatesField({ people, value, onChange, phase }: TeammatesFieldProps) {
  const { t } = useTranslation();
  const me = useSignedInUser();
  const saved = new Map(phase?.teammates.map((person) => [person.id, person]));
  const nameOf = (id: string) => people.find((p) => p.id === id)?.name ?? saved.get(id)?.name ?? "";
  const options = people.map((p) => ({
    value: p.id,
    label: p.name,
    description: t(`roles.${p.role}`),
  }));
  for (const person of phase?.teammates ?? []) {
    if (!options.some((o) => o.value === person.id))
      options.push({ value: person.id, label: person.name, description: "" });
  }
  const done = value.filter((t) => saved.get(t.userId)?.status === "done").length;

  const choose = (ids: string[]) =>
    onChange(ids.map((id) => value.find((t) => t.userId === id) ?? { userId: id, workNote: "" }));
  const note = (userId: string, workNote: string) =>
    onChange(value.map((t) => (t.userId === userId ? { ...t, workNote } : t)));

  return (
    <div className="grid gap-4">
      <MultiCombobox
        label={t("projects.phaseForm.teammates")}
        placeholder={t("projects.phaseForm.addTeammates")}
        searchPlaceholder={t("projects.form.searchPeople")}
        emptyText={t("projects.phaseForm.noTeamOptions")}
        removeLabel={(name) => t("projects.form.removeNamed", { name })}
        options={options}
        value={value.map((t) => t.userId)}
        onChange={choose}
      />
      {value.length > 0 && (
        <section aria-labelledby="assigned-heading" className="grid gap-2.5">
          <div className="flex items-center justify-between gap-2">
            <h3
              id="assigned-heading"
              className="text-xs font-bold tracking-[0.5px] text-ink-muted uppercase"
            >
              {t("projects.phaseForm.assigned")}
            </h3>
            <span className="text-xs text-ink-muted tabular-nums">
              {t("projects.phaseForm.doneCount", { count: done, total: value.length })}
            </span>
          </div>
          <ul className="grid gap-2.5">
            {value.map((teammate) => {
              const person = saved.get(teammate.userId);
              const role = people.find((p) => p.id === teammate.userId)?.role ?? person?.role;
              return (
                <li
                  key={teammate.userId}
                  className="grid gap-2.5 rounded-xl border border-line p-3"
                >
                  <div className="flex items-center gap-2.5">
                    <Avatar>
                      {person?.photoUrl && <AvatarImage src={person.photoUrl} alt="" />}
                      <AvatarFallback>{initialOf(nameOf(teammate.userId))}</AvatarFallback>
                    </Avatar>
                    <span className="grid min-w-0 flex-1">
                      <span className="truncate font-bold">
                        <bdi>{nameOf(teammate.userId)}</bdi>
                      </span>
                      {role && <span className="text-xs text-ink-muted">{t(`roles.${role}`)}</span>}
                    </span>
                    {phase && person && teammate.userId === me.id ? (
                      <OwnStatusSelect
                        projectId={phase.projectId}
                        phaseId={phase.id}
                        status={person.status}
                      />
                    ) : (
                      <StatusPill status={person?.status ?? "todo"} />
                    )}
                    <button
                      type="button"
                      onClick={() =>
                        choose(
                          value.filter((t) => t.userId !== teammate.userId).map((t) => t.userId),
                        )
                      }
                      aria-label={t("projects.form.removeNamed", { name: nameOf(teammate.userId) })}
                      className="grid size-7 place-items-center rounded-full hover:bg-nav-hover"
                    >
                      <X className="size-4" aria-hidden />
                    </button>
                  </div>
                  <Textarea
                    dir="auto"
                    rows={2}
                    className="min-h-16"
                    value={teammate.workNote}
                    onChange={(event) => note(teammate.userId, event.target.value)}
                    aria-label={t("projects.phaseForm.workNoteFor", {
                      name: nameOf(teammate.userId),
                    })}
                    placeholder={t("projects.phaseForm.workNote")}
                  />
                </li>
              );
            })}
          </ul>
        </section>
      )}
    </div>
  );
}
