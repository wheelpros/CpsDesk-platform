import type { ClientPhasePage, StaffPhasePage } from "@cpsdesk/contracts";
import { fileUrlOf } from "../file-url";
import { canEditPhase } from "../project-rules";
import type { StaffViewer } from "../project-viewer";
import { shortTime } from "./phase-view";
import type { PhasesRepository } from "./phases.repository";

type PhaseListRow = Awaited<ReturnType<PhasesRepository["page"]>>["rows"][number];
type Cover = PhaseListRow["cover"];

const coverUrlOf = (cover: Cover) =>
  cover?.id && cover.sha256 ? fileUrlOf({ id: cover.id, sha256: cover.sha256 }) : null;

/** A client's row: the title, the day and the cover, nothing about the team. */
export const clientPhaseRow = ({
  phase,
  cover,
}: PhaseListRow): ClientPhasePage["items"][number] => ({
  id: phase.id,
  title: phase.title,
  date: phase.date,
  isComplete: phase.isComplete,
  coverUrl: coverUrlOf(cover),
  approval: phase.approval,
});

export const staffPhaseRow =
  (viewer: StaffViewer) =>
  ({ phase, visibility, isOnPhase, cover }: PhaseListRow): StaffPhasePage["items"][number] => ({
    id: phase.id,
    title: phase.title,
    date: phase.date,
    time: shortTime(phase.time),
    visibility,
    isComplete: phase.isComplete,
    coverUrl: coverUrlOf(cover),
    approval: phase.approval,
    canEdit: isOnPhase || canEditPhase(viewer, phase),
  });
