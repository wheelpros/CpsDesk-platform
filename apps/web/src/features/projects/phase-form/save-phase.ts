import type { PhaseFileKind, StaffPhase } from "@cpsdesk/contracts";
import type { ImageChange } from "@/shared/ui/image-picker";
import { projectsApi } from "../projects-api";
import type { FileChanges } from "@/shared/ui/files/files-field";
import { phaseBodyOf, type PhaseFormValues } from "./phase-form-schema";
import type { SaveIntent } from "./schedule/phase-schedule";

export interface PhaseSave {
  projectId: string;
  /** The phase being edited; none for a new one. */
  phase?: StaffPhase;
  idempotencyKey: string;
  values: PhaseFormValues;
  intent: SaveIntent;
  cover: ImageChange;
  files: Record<PhaseFileKind, FileChanges>;
}

export interface PhaseSaved {
  id: string;
  /** Files the phase was saved without: the phase is kept, these can be tried again. */
  failedFiles: string[];
}

/**
 * Saves the phase, then its files. The phase comes first because files hang
 * off it; a file that fails doesn't undo the phase, and is named instead.
 */
export async function savePhase(save: PhaseSave): Promise<PhaseSaved> {
  const body = phaseBodyOf(save.values, save.intent, save.phase?.teammates);
  const id = save.phase
    ? (
        await projectsApi.updatePhase(save.projectId, save.phase.id, {
          ...body,
          version: save.phase.version,
        })
      ).id
    : (
        await projectsApi.createPhase(save.projectId, {
          ...body,
          idempotencyKey: save.idempotencyKey,
        })
      ).id;

  const failedFiles: string[] = [];
  const attempt = async (name: string, work: () => Promise<unknown>) => {
    await work().catch(() => failedFiles.push(name));
  };
  if (save.cover && "file" in save.cover) {
    const file = save.cover.file;
    await attempt(file.name, () => projectsApi.setCover(save.projectId, id, file));
  }
  if (save.cover && "remove" in save.cover) {
    await attempt("cover", () => projectsApi.removeCover(save.projectId, id));
  }
  for (const [kind, changes] of Object.entries(save.files) as [PhaseFileKind, FileChanges][]) {
    for (const fileId of changes.remove) {
      await attempt(fileId, () => projectsApi.removeFile(save.projectId, id, fileId));
    }
    for (const file of changes.add) {
      await attempt(file.name, () => projectsApi.addFile(save.projectId, id, kind, file));
    }
  }
  return { id, failedFiles };
}
