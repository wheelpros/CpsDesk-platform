import { Injectable } from "@nestjs/common";
import type { TeamSubmission } from "@cpsdesk/contracts";
import { afterCommit, type Actor } from "@cpsdesk/db";
import type { UserRow } from "../../../core/auth/sessions/sessions.repository";
import { isUuid, notFound } from "../../../core/http/not-found";
import { StorageService } from "../../../core/storage/storage.service";
import { cleanFileName } from "../../../core/storage/upload/document-kind";
import { fileKindOf, nameWithExtension } from "../../../core/storage/upload/file-kind";
import type { SpooledUpload } from "../../../core/storage/upload/spool-upload";
import { TeamViewers } from "../team-viewer";
import { AnswerRepository } from "./answer.repository";

@Injectable()
export class TeamAnswerService {
  constructor(
    private readonly viewers: TeamViewers,
    private readonly repository: AnswerRepository,
    private readonly storage: StorageService,
  ) {}
  async submit(
    agencyId: string,
    user: UserRow,
    formId: string,
    input: TeamSubmission,
    actor: Actor,
  ) {
    if (!isUuid(formId)) throw notFound();
    const viewer = await this.viewers.of(agencyId, user);
    const keys = await this.repository.submit(
      agencyId,
      { formId, userId: viewer.id },
      input,
      actor,
    );
    await afterCommit(() => this.storage.removeQuietly(keys));
  }
  async uploader(agencyId: string, user: UserRow, formId: string, questionId: string) {
    if (!isUuid(formId) || !isUuid(questionId)) throw notFound();
    const viewer = await this.viewers.of(agencyId, user);
    const at = { formId, userId: viewer.id };
    await this.repository.check(agencyId, at, questionId);
    return async (upload: SpooledUpload) => {
      const type = await fileKindOf(upload.path, upload.name);
      const name = cleanFileName(
        nameWithExtension(upload.name, type),
        "file." + type.extensions[0],
      );
      const stored = await this.storage.putSpooled(
        agencyId,
        "team-forms/" + formId,
        upload,
        type.contentType,
      );
      const { id, replaced } = await this.repository
        .replace(agencyId, at, questionId, {
          storageKey: stored.key,
          contentType: type.contentType,
          name,
          sha256: stored.sha256,
          sizeBytes: stored.sizeBytes,
        })
        .catch(async (error: unknown) => {
          await this.storage.removeQuietly([stored.key]);
          throw error;
        });
      if (replaced) await this.storage.removeQuietly([replaced]);
      return { id, name, sizeBytes: stored.sizeBytes };
    };
  }
}
