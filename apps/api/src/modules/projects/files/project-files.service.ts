import { ConflictException, ForbiddenException, Injectable } from "@nestjs/common";
import { PHASE_FILE_LIMIT, type Phase, type PhaseFileKind, type Project } from "@cpsdesk/contracts";
import type { Actor, FilePurpose } from "@cpsdesk/db";
import type { UserRow } from "../../../core/auth/sessions/sessions.repository";
import { isUuid, notFound } from "../../../core/http/not-found";
import { cleanFileName, sniffDocument } from "../../../core/storage/upload/document-kind";
import type { Upload } from "../../../core/storage/upload/read-upload";
import { toStoredImage } from "../../../core/storage/image/stored-image";
import { StorageService } from "../../../core/storage/storage.service";
import { PhasesService } from "../phases/phases.service";
import { canEditPhase, canEditProject } from "../project-rules";
import { ProjectViewerService } from "../project-viewer";
import { ProjectsService } from "../projects.service";
import {
  ProjectFilesRepository,
  type NewFile,
  type StoredFileRow,
} from "./project-files.repository";

/** The lists a phase keeps, as the API names them. */
export const PHASE_FILE_KINDS = {
  team: "phase_team",
  client: "phase_client",
  gallery: "phase_gallery",
  client_images: "phase_client_image",
} as const satisfies Record<PhaseFileKind, FilePurpose>;

const IMAGE_PURPOSES: readonly FilePurpose[] = [
  "phase_gallery",
  "phase_client_image",
  "phase_cover",
  "project_image",
];

interface Prepared {
  bytes: Buffer;
  name: string;
  contentType: string;
}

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
    await this.editablePhase(agencyId, user, ids);
    const prepared = await prepare(purpose, upload);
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
    await this.editablePhase(agencyId, user, ids);
    if (match.id !== undefined && !isUuid(match.id)) throw notFound();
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
    await this.editableProject(agencyId, user, projectId);
    const prepared = await prepare("project_image", upload);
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
    await this.editableProject(agencyId, user, projectId);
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
    prepared: Prepared,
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

  private async editablePhase(
    agencyId: string,
    user: UserRow,
    ids: { projectId: string; phaseId: string },
  ) {
    const viewer = await this.viewers.staff(agencyId, user);
    const { record } = await this.phases.visible(agencyId, viewer, ids.projectId, ids.phaseId);
    if (!canEditPhase(viewer, record.phase))
      throw new ForbiddenException("You can't edit this phase");
  }

  private async editableProject(agencyId: string, user: UserRow, projectId: string) {
    const viewer = await this.viewers.staff(agencyId, user);
    const record = await this.projects.visible(agencyId, viewer, projectId);
    if (!canEditProject(viewer, record.project)) {
      throw new ForbiddenException("You can't edit this project");
    }
  }
}

/** Images are re-encoded; documents keep their bytes once their type is known from them. */
async function prepare(purpose: FilePurpose, upload: Upload): Promise<Prepared> {
  if (IMAGE_PURPOSES.includes(purpose)) {
    const image = await toStoredImage(upload.bytes);
    const base = cleanFileName(upload.name, "image").replace(/\.[^.]*$/, "");
    return {
      bytes: image.content,
      name: `${base || "image"}.webp`,
      contentType: image.contentType,
    };
  }
  const kind = sniffDocument(upload.bytes, upload.name);
  return {
    bytes: upload.bytes,
    name: cleanFileName(upload.name, `file.${kind.extension}`),
    contentType: kind.contentType,
  };
}

export const isImagePurpose = (purpose: FilePurpose) => IMAGE_PURPOSES.includes(purpose);
