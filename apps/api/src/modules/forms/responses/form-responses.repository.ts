import { Inject, Injectable } from "@nestjs/common";
import type { AuditAction, FormAnswer, FormResponse, FormSection } from "@cpsdesk/contracts";
import {
  and,
  eq,
  formAnswerFiles,
  formAnswers,
  formResponses,
  forms,
  recordAudit,
  withTenant,
  type Actor,
  type Db,
  type TenantTx,
} from "@cpsdesk/db";
import { DB } from "../../../core/database/database.module";
import { listedFor, responseOpenTo } from "../form-scope";
import { sectionsOf } from "../form-structure.repository";
import type { StaffFormsViewer } from "../forms-viewer";

type AnswerFileRow = typeof formAnswerFiles.$inferSelect;

export interface ReadableResponse {
  title: string;
  sections: FormSection[];
  response: FormResponse;
}

/** Reading what clients sent. Every query runs inside the agency's transaction. */
@Injectable()
export class FormResponsesRepository {
  constructor(@Inject(DB) private readonly db: Db) {}

  /** The answers, if the viewer may read them. */
  async find(
    agencyId: string,
    viewer: StaffFormsViewer,
    formId: string,
  ): Promise<ReadableResponse | null> {
    return withTenant(this.db, agencyId, async (tx) => {
      const [form] = await tx
        .select({ title: forms.title })
        .from(forms)
        .where(and(eq(forms.id, formId), listedFor(viewer), responseOpenTo(viewer)));
      const response =
        form && (await responseOf(tx, formId, (id) => `/api/forms/${formId}/files/${id}`));
      if (!response) return null;
      return { title: form.title, sections: await sectionsOf(tx, formId), response };
    });
  }

  async findFile(
    agencyId: string,
    viewer: StaffFormsViewer,
    formId: string,
    fileId: string,
  ): Promise<AnswerFileRow | null> {
    return withTenant(this.db, agencyId, async (tx) => {
      const [row] = await tx
        .select({ file: formAnswerFiles })
        .from(formAnswerFiles)
        .innerJoin(formResponses, eq(formResponses.id, formAnswerFiles.responseId))
        .innerJoin(forms, eq(forms.id, formResponses.formId))
        .where(
          and(
            eq(formAnswerFiles.id, fileId),
            eq(forms.id, formId),
            listedFor(viewer),
            responseOpenTo(viewer),
          ),
        );
      return row?.file ?? null;
    });
  }

  async recordExport(agencyId: string, formId: string, actor: Actor): Promise<void> {
    await this.record(agencyId, formId, "form.response_exported", undefined, actor);
  }

  async recordDownload(agencyId: string, file: AnswerFileRow, actor: Actor): Promise<void> {
    await this.record(
      agencyId,
      file.formId,
      "form.file_downloaded",
      { fileId: file.id, name: file.name },
      actor,
    );
  }

  private async record(
    agencyId: string,
    formId: string,
    action: AuditAction,
    after: object | undefined,
    actor: Actor,
  ): Promise<void> {
    await withTenant(this.db, agencyId, (tx) =>
      recordAudit(tx, agencyId, actor, { action, targetType: "form", targetId: formId, after }),
    );
  }
}

/** A form's answers, or null until it has been answered. */
export async function responseOf(
  tx: TenantTx,
  formId: string,
  downloadUrl: (fileId: string) => string,
): Promise<FormResponse | null> {
  const [response] = await tx.select().from(formResponses).where(eq(formResponses.formId, formId));
  if (!response) return null;
  const typed = await tx.select().from(formAnswers).where(eq(formAnswers.responseId, response.id));
  const files = await tx
    .select()
    .from(formAnswerFiles)
    .where(eq(formAnswerFiles.responseId, response.id));
  return {
    submittedBy: response.submittedByName,
    submittedAt: response.submittedAt.toISOString(),
    answers: [
      ...typed.map(({ questionId, text, choices }): FormAnswer => ({
        questionId,
        text,
        choices,
        file: null,
      })),
      ...files.map(({ id, questionId, name, sizeBytes }): FormAnswer => ({
        questionId,
        text: null,
        choices: null,
        file: { id, name, sizeBytes, downloadUrl: downloadUrl(id) },
      })),
    ],
  };
}
