import { BadRequestException, Injectable } from "@nestjs/common";
import type {
  MyForm,
  MyFormPage,
  MyFormsQuery,
  SaveDraft,
  SubmitForm,
  UploadedAnswerFile,
} from "@cpsdesk/contracts";
import { afterCommit, type Actor, type AgencyRow } from "@cpsdesk/db";
import type { UserRow } from "../../../core/auth/sessions/sessions.repository";
import { isUuid, notFound } from "../../../core/http/not-found";
import { pageFrom } from "../../../core/http/paging";
import { cleanFileName } from "../../../core/storage/upload/document-kind";
import { fileKindOf, nameWithExtension } from "../../../core/storage/upload/file-kind";
import type { SpooledUpload } from "../../../core/storage/upload/spool-upload";
import { StorageService } from "../../../core/storage/storage.service";
import { alreadyAnswered, formChanged } from "../form-errors";
import { FormsViewerService, type ClientFormsViewer } from "../forms-viewer";
import { FormNotifier } from "../notify/form-notifier";
import { AnswerFilesRepository } from "./answer-files.repository";
import { MyFormsRepository } from "./my-forms.repository";
import { SubmissionsRepository } from "./submissions.repository";

/** A client's Forms page: finding, answering and reading back their company's forms. */
@Injectable()
export class MyFormsService {
  constructor(
    private readonly viewers: FormsViewerService,
    private readonly forms: MyFormsRepository,
    private readonly submissions: SubmissionsRepository,
    private readonly files: AnswerFilesRepository,
    private readonly notifier: FormNotifier,
    private readonly storage: StorageService,
  ) {}

  async page(agencyId: string, user: UserRow, query: MyFormsQuery): Promise<MyFormPage> {
    const viewer = this.viewers.client(user);
    const { items, total, counts } = await this.forms.page(agencyId, viewer, query);
    return { ...pageFrom(items, total, query.page), counts };
  }

  async open(agencyId: string, user: UserRow, id: string): Promise<MyForm> {
    const form = isUuid(id) ? await this.forms.find(agencyId, this.viewers.client(user), id) : null;
    if (!form) throw notFound();
    return form;
  }

  async forConnection(agencyId: string, user: UserRow, id: string) {
    const form = await this.open(agencyId, user, id);
    const uploads = await this.files.waiting(agencyId, this.viewers.client(user), id);
    return { ...form, uploads };
  }

  async saveDraft(agencyId: string, user: UserRow, id: string, draft: SaveDraft): Promise<void> {
    const viewer = this.viewers.client(user);
    const saved = isUuid(id) && (await this.forms.saveDraft(agencyId, viewer, id, draft));
    if (!saved) throw notFound();
  }

  async submit(
    agency: AgencyRow,
    user: UserRow,
    id: string,
    input: SubmitForm,
    actor: Actor,
  ): Promise<void> {
    const viewer = this.viewers.client(user);
    if (!isUuid(id)) throw notFound();
    const outcome = await this.submissions.submit(agency.id, viewer, id, input, actor);
    switch (outcome.kind) {
      case "gone":
        throw notFound();
      case "changed":
        throw formChanged();
      case "answered":
        throw alreadyAnswered(outcome.by);
      case "problem":
        throw new BadRequestException(
          `answers.${outcome.problem.questionId}: ${outcome.problem.problem}`,
        );
      case "sent":
        await afterCommit(async () => {
          await this.storage.removeQuietly(outcome.unusedKeys);
          await this.notifier.answered(agency, id, user);
        });
    }
  }

  /** Checked before the body is read, so nobody else can send bytes. */
  async uploader(
    agencyId: string,
    user: UserRow,
    at: { formId: string; questionId: string },
  ): Promise<ClientFormsViewer> {
    const viewer = this.viewers.client(user);
    const known = isUuid(at.formId) && isUuid(at.questionId);
    if (!known || !(await this.files.takesFile(agencyId, viewer, at.formId, at.questionId))) {
      throw notFound();
    }
    return viewer;
  }

  /** Nothing is kept until the type is known from the bytes; a failed save takes its object back. */
  async upload(
    agencyId: string,
    viewer: ClientFormsViewer,
    at: { formId: string; questionId: string },
    upload: SpooledUpload,
  ): Promise<UploadedAnswerFile> {
    const type = await fileKindOf(upload.path, upload.name);
    const name = cleanFileName(nameWithExtension(upload.name, type), `file.${type.extensions[0]}`);
    const stored = await this.storage.putSpooled(
      agencyId,
      `forms/${at.formId}`,
      upload,
      type.contentType,
    );
    try {
      const { id, replacedKey } = await this.files.replace(agencyId, viewer, at, {
        name,
        contentType: type.contentType,
        sizeBytes: stored.sizeBytes,
        sha256: stored.sha256,
        storageKey: stored.key,
      });
      if (replacedKey) await this.storage.removeQuietly([replacedKey]);
      return { id, name, sizeBytes: stored.sizeBytes };
    } catch (error) {
      await this.storage.removeQuietly([stored.key]);
      throw error;
    }
  }

  async downloadLink(
    agencyId: string,
    user: UserRow,
    formId: string,
    fileId: string,
  ): Promise<string> {
    const viewer = this.viewers.client(user);
    const file =
      isUuid(formId) && isUuid(fileId)
        ? await this.files.findSent(agencyId, viewer, formId, fileId)
        : null;
    if (!file) throw notFound();
    return this.storage.downloadUrl(file.storageKey, file.name);
  }
}
