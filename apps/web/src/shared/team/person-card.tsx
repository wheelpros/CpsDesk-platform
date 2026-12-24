import { WORK_NOTE_MAX_LENGTH } from "@cpsdesk/contracts";
import { X } from "lucide-react";
import { useTranslation } from "react-i18next";
import { RequireEstimate } from "@/shared/estimates/require-estimate";
import { isolate } from "@/shared/lib/bidi";
import { Button } from "@/shared/ui/button";
import { Textarea } from "@/shared/ui/textarea";
import { ProgressSelect } from "./progress-select";
import type { TeamMember } from "./team-member";

interface PersonCardProps {
  person: { name: string; role: string | null };
  member: TeamMember;
  onChange: (fields: Partial<TeamMember>) => void;
  onRemove: () => void;
  disabled: boolean;
}

/**
 * One person in a Team step: how far they are, what they are asked to do and
 * whether they estimate first. Their own work note stays on the phase or post page.
 */
export function PersonCard({ person, member, onChange, onRemove, disabled }: PersonCardProps) {
  const { t } = useTranslation();
  const name = isolate(person.name);
  return (
    <li className="grid gap-3 px-3.5 py-3">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <div className="grid min-w-0 flex-1 basis-40">
          <bdi className="text-[13px] font-bold break-words">{person.name}</bdi>
          {person.role && (
            <span className="text-xs text-ink-muted">{t(`roles.${person.role}`)}</span>
          )}
        </div>
        <span data-slot="person-status" className="ms-auto flex shrink-0 items-center gap-1">
          <ProgressSelect
            value={member.status}
            onChange={(status) => onChange({ status })}
            label={t("workTeam.statusOf", { name })}
            disabled={disabled}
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
    </li>
  );
}
