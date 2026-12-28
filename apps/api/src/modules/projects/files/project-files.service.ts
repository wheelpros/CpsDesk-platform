import { ConflictException, ForbiddenException, Injectable } from "@nestjs/common";
import { PHASE_FILE_LIMIT, type Phase, type Project } from "@cpsdesk/contracts";
import type { Actor, FilePurpose } from "@cpsdesk/db";
import type { UserRow } from "../../../core/auth/sessions/sessions.repository";
import { isUuid, notFound } from "../../../core/http/not-found";
import type { Upload } from "../../../core/storage/upload/read-upload";
import { StorageService } from "../../../core/storage/storage.service";
import { ownPartError } from "../../assignments/own-part-refusal";
import type { PhaseRecord } from "../phases/phases.repository";
import { PhasesService } from "../phases/phases.service";
import { canEditPhase, phaseInputLock } from "../project-rules";
import { ProjectViewerService, type StaffViewer } from "../project-viewer";
import { ProjectsService } from "../projects.service";
import { prepareProjectFile, type PreparedProjectFile } from "./prepare-project-file";
import { inputOfPurpose } from "./project-file-purposes";
import {
  ProjectFilesRepository,
  type NewFile,
  type StoredFileRow,
} from "./project-files.repository";

/**
 * Files on projects and phases: uploads, removals and checked downloads. The
 * bytes go to storage before the row is written, and are taken back out if
 * the row can't be; objects of removed rows go once the removal has committed.
 */
@Injectable()
export class ProjectFilesService {
  constructor(
    private readonly viewers: ProjectViewerService,
    private readonly projects: ProjectsService,
    private readonly phases: PhasesService,
    private readonly files: ProjectFilesRepository,
    private readonly storage: StorageService,
  ) {}

  async addToPhase(
    agencyId: string,
    user: UserRow,
    ids: { projectId: string; phaseId: string },
    purpose: FilePurpose,
    upload: Upload,
    actor: Actor,
  ): Promise<Phase> {
    const viewer = await this.viewers.staff(agencyId, user);
    const { record } = await this.phases.visible(agencyId, viewer, ids.projectId, ids.phaseId);
    allowChange(viewer, record, purpose);
    const prepared = await prepareProjectFile(purpose, upload);
    await this.store(agencyId, { ...ids, purpose }, prepared, actor);
    return this.phases.get(agencyId, user, ids.projectId, ids.phaseId);
  }

  async removeFromPhase(
    agencyId: string,
    user: UserRow,
    ids: { projectId: string; phaseId: string },
    match: { id?: string; purpose?: FilePurpose },
    actor: Actor,
  ): Promise<Phase> {
    const viewer = await this.viewers.staff(agencyId, user);
    const { record } = await this.phases.visible(agencyId, viewer, ids.projectId, ids.phaseId);
    const file = record.files.find(
      ({ id, purpose }) => id === (match.id ?? id) && purpose === (match.purpose ?? purpose),
    );
    if (!file) throw notFound();
    allowChange(viewer, record, file.purpose);
    const key = await this.files.remove(agencyId, ids, match, actor);
    if (!key) throw notFound();
    await this.storage.removeQuietly([key]);
    return this.phases.get(agencyId, user, ids.projectId, ids.phaseId);
  }

  async setProjectImage(
    agencyId: string,
    user: UserRow,
    projectId: string,
    upload: Upload,
    actor: Actor,
  ): Promise<Project> {
    await this.projects.editable(agencyId, user, projectId);
    const prepared = await prepareProjectFile("project_image", upload);
    await this.store(
      agencyId,
      { projectId, phaseId: null, purpose: "project_image" },
      prepared,
      actor,
    );
    return this.projects.get(agencyId, user, projectId);
  }

  async removeProjectImage(
    agencyId: string,
    user: UserRow,
    projectId: string,
    actor: Actor,
  ): Promise<Project> {
    await this.projects.editable(agencyId, user, projectId);
    const owner = { projectId, phaseId: null };
    const key = await this.files.remove(agencyId, owner, { purpose: "project_image" }, actor);
    if (key) await this.storage.removeQuietly([key]);
    return this.projects.get(agencyId, user, projectId);
  }

  /** The file and its bytes, when the viewer may see what it belongs to. */
  async download(
    agencyId: string,
    user: UserRow,
    id: string,
  ): Promise<{ file: StoredFileRow; bytes: Buffer }> {
    const viewer = await this.viewers.of(agencyId, user);
    const file = isUuid(id) ? await this.files.findVisible(agencyId, viewer, id) : null;
    const bytes = file ? await this.storage.read(file.storageKey) : null;
    if (!file || !bytes) throw notFound();
    return { file, bytes };
  }

  private async store(
    agencyId: string,
    owner: { projectId: string; phaseId: string | null; purpose: FilePurpose },
    prepared: PreparedProjectFile,
    actor: Actor,
  ) {
    const folder = owner.phaseId
      ? `projects/${owner.projectId}/phases/${owner.phaseId}`
      : `projects/${owner.projectId}`;
    const put = await this.storage.put(agencyId, folder, prepared.bytes, prepared.contentType);
    const file: NewFile = {
      ...owner,
      ...put,
      name: prepared.name,
      contentType: prepared.contentType,
    };
    const outcome = await this.files.add(agencyId, file, actor).catch(async (error: unknown) => {
      await this.storage.removeQuietly([put.key]);
      throw error;
    });
    if (outcome.kind !== "added") await this.storage.removeQuietly([put.key]);
    if (outcome.kind === "gone") throw notFound();
    if (outcome.kind === "full") {
      throw new ConflictException(`A phase keeps up to ${PHASE_FILE_LIMIT} files in each list`);
    }
    if (outcome.replacedKey) await this.storage.removeQuietly([outcome.replacedKey]);
  }
}

/** Whoever edits the whole phase, and a teammate given this input while their inputs are open. */
function allowChange(viewer: StaffViewer, record: PhaseRecord, purpose: FilePurpose) {
  if (canEditPhase(viewer, record.phase)) return;
  const part = record.teammates.find((mate) => mate.id === viewer.id);
  if (!part) throw new ForbiddenException("You can't edit this phase");
  const input = inputOfPurpose(purpose);
  if (!input || !part.inputs.includes(input)) {
    throw ownPartError({ refusal: "not_given" }, "phase");
  }
  const isLive = record.visibility === "published";
  if (phaseInputLock({ approval: record.phase.approval, isLive })) {
    throw ownPartError({ refusal: "locked" }, "phase");
  }
}
