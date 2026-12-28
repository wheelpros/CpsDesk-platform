import type { Phase, StoredFile } from "@cpsdesk/contracts";
import type { FilePurpose } from "@cpsdesk/db";
import { mayAnswer, presentRounds } from "../../approvals/approval-round";
import { photoUrlOf } from "../../photos/photo-url";
import { fileUrlOf } from "../file-url";
import { canAskPhaseApproval, canEditNotes, canEditPhase, phaseInputLock } from "../project-rules";
import type { ProjectViewer } from "../project-viewer";
import type { ProjectRecord } from "../projects.repository";
import type { PhaseRecord, StoredFileRow } from "./phases.repository";

/** Postgres answers 14:30:00; pages show 14:30. */
export const shortTime = (time: string | null) => time?.slice(0, 5) ?? null;

const toFile = (file: StoredFileRow): StoredFile => ({
  id: file.id,
  name: file.name,
  contentType: file.contentType,
  sizeBytes: file.sizeBytes,
  url: fileUrlOf(file),
});

const filesOf = (record: PhaseRecord, purpose: FilePurpose) =>
  record.files.filter((file) => file.purpose === purpose).map(toFile);

/**
 * One phase in the viewer's shape. A client gets only what the client page
 * shows: never the team, notes, team files, gallery or priority.
 */
export function presentPhase(
  viewer: ProjectViewer,
  project: ProjectRecord,
  record: PhaseRecord,
): Phase {
  const { phase } = record;
  const cover = filesOf(record, "phase_cover")[0] ?? null;
  const approval = { approval: phase.approval, ...presentRounds(record.rounds) };
  if (viewer.kind === "client") {
    return {
      view: "client",
      id: phase.id,
      projectId: phase.projectId,
      title: phase.title,
      link: phase.link,
      description: phase.description ?? "",
      date: phase.date,
      isComplete: phase.isComplete,
      cover,
      clientFiles: filesOf(record, "phase_client"),
      clientImages: filesOf(record, "phase_client_image"),
      ...approval,
      can: { answer: phase.approval === "pending" && mayAnswer(viewer.id, record.rounds) },
    };
  }
  const mayEdit = canEditPhase(viewer, phase);
  return {
    view: "staff",
    id: phase.id,
    projectId: phase.projectId,
    client: { id: project.project.clientAccountId, name: project.clientName },
    title: phase.title,
    link: phase.link,
    description: phase.description ?? "",
    date: phase.date,
    time: shortTime(phase.time),
    dueDate: phase.dueDate,
    priority: phase.priority,
    notes: phase.notes,
    visibility: record.visibility,
    isComplete: phase.isComplete,
    cover,
    teamFiles: filesOf(record, "phase_team"),
    clientFiles: filesOf(record, "phase_client"),
    gallery: filesOf(record, "phase_gallery"),
    clientImages: filesOf(record, "phase_client_image"),
    teammates: record.teammates.map((teammate) => ({
      id: teammate.id,
      name: teammate.name,
      role: teammate.role,
      photoUrl: photoUrlOf(teammate.id, teammate.photoSha256),
      inputs: teammate.inputs,
      assignmentNote: teammate.assignmentNote,
      workNote: teammate.workNote,
      status: teammate.status,
      requireEstimate: teammate.requireEstimate,
      estimateMinutes: teammate.estimateMinutes,
      active: teammate.active,
    })),
    inputLock: phaseInputLock({
      approval: phase.approval,
      isLive: record.visibility === "published",
    }),
    ...approval,
    can: {
      edit: mayEdit,
      delete: mayEdit,
      setOwnStatus: record.teammates.some((teammate) => teammate.id === viewer.id),
      editNotes: canEditNotes(viewer, phase),
      askApproval: canAskPhaseApproval(viewer, phase),
    },
    position: record.position,
    version: phase.version,
  };
}
