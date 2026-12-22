import type { AssignmentStatus, StaffPhase } from "@cpsdesk/contracts";
import { X } from "lucide-react";
import { useTranslation } from "react-i18next";
import { RequireEstimate } from "@/shared/estimates/require-estimate";
import { cn } from "@/shared/lib/cn";
import { Avatar, AvatarFallback, AvatarImage, initialOf } from "@/shared/ui/avatar";
import { Button } from "@/shared/ui/button";
import { AssignmentStatusSelect } from "@/features/projects/assignment-status-select";
import { OwnNote } from "@/features/projects/own-note";
import { STATUS_RING } from "./progress-head";

export interface RowPerson {
  id: string;
  name: string;
  role: string | null;
  photoUrl: string | null;
  status: AssignmentStatus;
  requireEstimate: boolean;
  workNote: string | null;
  isMe: boolean;
  /** On the phase as saved; someone just added has no note yet. */
  isSaved: boolean;
}

interface PersonRowProps {
  person: RowPerson;
  phase?: StaffPhase;
  onStatus: (status: AssignmentStatus) => void;
  onRequireEstimate: (required: boolean) => void;
  onRemove: () => void;
  disabled: boolean;
}

/**
 * One person on the phase: their photo ringed in their status's colour, name
 * and role (wrapping, never pushed aside), then their status at the end of
 * the line. Only the signed-in person writes their own note.
 */
export function PersonRow(props: PersonRowProps) {
  const { person, phase, onStatus, onRequireEstimate, onRemove, disabled } = props;
  const { t } = useTranslation();
  const ownsNote = person.isMe && person.isSaved && phase;
  return (
    <li
      className={cn(
        "grid gap-2.5 border-t border-line px-3.5 py-3 first:border-t-0",
        person.isMe && "bg-brand-soft/60",
      )}
    >
      <div className="flex flex-wrap items-center gap-2.5">
        <div className="flex min-w-0 flex-1 basis-48 items-center gap-2.5">
          <Avatar
            className={cn("ring-2 ring-offset-2 ring-offset-surface", STATUS_RING[person.status])}
          >
            {person.photoUrl && <AvatarImage src={person.photoUrl} alt="" />}
            <AvatarFallback>{initialOf(person.name)}</AvatarFallback>
          </Avatar>
          <span className="grid min-w-0 flex-1">
            <span className="font-bold break-words">
              <bdi>{person.name}</bdi>
              {person.isMe && (
                <span className="ms-1.5 rounded-md bg-brand px-1.5 py-px align-middle text-[10px] font-extrabold text-brand-ink">
                  {t("projects.phaseForm.you")}
                </span>
              )}
            </span>
            {person.role && (
              <span className="text-xs text-ink-muted">{t(`roles.${person.role}`)}</span>
            )}
          </span>
        </div>
        <span data-slot="person-status" className="ms-auto flex shrink-0 items-center gap-1">
          <AssignmentStatusSelect
            value={person.status}
            onChange={onStatus}
            label={t("projects.phaseForm.statusOf", { name: person.name })}
            disabled={disabled}
          />
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="size-8"
            aria-label={t("projects.form.removeNamed", { name: person.name })}
            onClick={onRemove}
            disabled={disabled}
          >
            <X aria-hidden />
          </Button>
        </span>
      </div>
      <div className="ps-11.5">
        <RequireEstimate
          checked={person.requireEstimate}
          onChange={onRequireEstimate}
          disabled={disabled}
        />
      </div>
      {ownsNote ? (
        <OwnNote
          projectId={phase.projectId}
          phaseId={phase.id}
          note={person.workNote}
          name={person.name}
        />
      ) : (
        <p className="ps-11.5 text-[13px] text-ink-muted">
          {person.workNote ? (
            <bdi className="text-ink">{person.workNote}</bdi>
          ) : (
            t(person.isSaved ? "projects.phaseForm.noNote" : "projects.phaseForm.notSavedYet")
          )}
        </p>
      )}
    </li>
  );
}
