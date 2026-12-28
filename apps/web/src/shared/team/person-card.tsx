import { WORK_NOTE_MAX_LENGTH } from "@cpsdesk/contracts";
import { X } from "lucide-react";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { RequireEstimate } from "@/shared/estimates/require-estimate";
import { isolate } from "@/shared/lib/bidi";
import { Button } from "@/shared/ui/button";
import { Textarea } from "@/shared/ui/textarea";
import { InputPicker } from "./inputs/input-picker";
import type { WorkInputs } from "./inputs/work-inputs";
import { MemberName } from "./member/member-name";
import { ProgressSelect } from "./progress-select";
import { givenInputs, type TeamMember } from "./team-member";

interface PersonCardProps<Input extends string> {
  person: { name: string; role: string | null };
  member: TeamMember<Input>;
  inputs: WorkInputs<Input>;
  onChange: (fields: Partial<TeamMember<Input>>) => void;
  onRemove: () => void;
  disabled: boolean;
  /** The progress stays open to the person themselves where the rest of the team is closed. */
  statusDisabled: boolean;
  /** What only the person themselves fills in, on their own card. */
  own?: ReactNode;
}

/**
 * One person in a Team step: how far they are, what they fill in, what they
 * are asked to do and whether they estimate first.
 */
export function PersonCard<Input extends string>(props: PersonCardProps<Input>) {
  const { person, member, inputs, onChange, onRemove, disabled, statusDisabled, own } = props;
  const { t } = useTranslation();
  const name = isolate(person.name);
  return (
    <li className="grid gap-3 px-3.5 py-3">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <div className="min-w-0 flex-1 basis-40">
          <MemberName name={person.name} role={person.role && t(`roles.${person.role}`)} />
        </div>
        <span data-slot="person-status" className="ms-auto flex shrink-0 items-center gap-1">
          <ProgressSelect
            value={member.status}
            onChange={(status) => onChange({ status })}
            label={t("workTeam.statusOf", { name })}
            disabled={statusDisabled}
          />
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="size-8"
            aria-label={t("workTeam.remove", { name })}
            onClick={onRemove}
            disabled={disabled}
          >
            <X aria-hidden />
          </Button>
        </span>
      </div>
      <InputPicker
        all={inputs.all}
        labelOf={inputs.labelOf}
        name={name}
        value={member.inputs}
        onChange={(next) => onChange(givenInputs(member, next, inputs.state))}
        disabled={disabled}
      />
      <Textarea
        dir="auto"
        rows={2}
        maxLength={WORK_NOTE_MAX_LENGTH}
        disabled={disabled}
        aria-label={t("workTeam.assignmentNoteFor", { name })}
        placeholder={t("workTeam.assignmentNote")}
        value={member.assignmentNote}
        onChange={(event) => onChange({ assignmentNote: event.target.value })}
      />
      <RequireEstimate
        checked={member.requireEstimate}
        disabled={disabled}
        onChange={(requireEstimate) => onChange({ requireEstimate })}
      />
      {own}
    </li>
  );
}
