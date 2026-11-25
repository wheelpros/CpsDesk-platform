import type { AssignmentStatus, StaffPhase } from "@cpsdesk/contracts";
import { X } from "lucide-react";
import { useTranslation } from "react-i18next";
import { cn } from "@/shared/lib/cn";
import { Avatar, AvatarFallback, AvatarImage, initialOf } from "@/shared/ui/avatar";
import { OwnStatusSelect, StatusPill } from "@/features/projects/own-status";
import { OwnNote } from "../notes/own-note";
import { STATUS_RING } from "./progress-head";

export interface RowPerson {
  id: string;
  name: string;
  role: string | null;
  photoUrl: string | null;
  status: AssignmentStatus;
  workNote: string | null;
  isMe: boolean;
  /** On the phase as saved; someone just added has no status or note yet. */
  isSaved: boolean;
}

interface PersonRowProps {
  person: RowPerson;
  phase?: StaffPhase;
  onRemove: () => void;
}

/**
 * One person on the phase: their photo ringed in their status's colour, name
 * and role (wrapping, never pushed aside), then their status at the end of
 * the line. Only the signed-in person changes their own status and note.
 */
export function PersonRow({ person, phase, onRemove }: PersonRowProps) {
  const { t } = useTranslation();
  const ownsRow = person.isMe && person.isSaved && phase;
  return (
    <li
      className={cn(
        "grid gap-2.5 border-t border-line px-3.5 py-3 first:border-t-0",
        person.isMe && "bg-brand-soft/60",
      )}
    >
      <div className="flex items-center gap-2.5">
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
        <span data-slot="person-status" className="shrink-0 whitespace-nowrap">
          {ownsRow ? (
            <OwnStatusSelect
              projectId={phase.projectId}
              phaseId={phase.id}
              status={person.status}
            />
          ) : (
            <StatusPill status={person.status} />
          )}
        </span>
        <button
          type="button"
          onClick={onRemove}
          aria-label={t("projects.form.removeNamed", { name: person.name })}
          className="grid size-8 shrink-0 place-items-center rounded-lg text-ink-muted hover:bg-danger-soft hover:text-danger"
        >
          <X className="size-4" aria-hidden />
        </button>
      </div>
      {ownsRow ? (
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
