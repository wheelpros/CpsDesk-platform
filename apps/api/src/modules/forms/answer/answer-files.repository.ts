import { Inject, Injectable } from "@nestjs/common";
import {
  and,
  eq,
  formAnswerFiles,
  formQuestions,
  forms,
  isNotNull,
  isNull,
  withTenant,
  type Db,
} from "@cpsdesk/db";
import { DB } from "../../../core/database/database.module";
import type { ClientFormsViewer } from "../forms-viewer";
import { releasedTo } from "./my-forms.repository";

export type AnswerFileRow = typeof formAnswerFiles.$inferSelect;
export type NewAnswerFile = Pick<
  AnswerFileRow,
  "name" | "contentType" | "sizeBytes" | "sha256" | "storageKey"
>;

/** Files a client uploads to answer with. */
@Injectable()
export class AnswerFilesRepository {
  constructor(@Inject(DB) private readonly db: Db) {}

  /** Only the person's own pending files can be named in a submission. */
  waiting(agencyId: string, viewer: ClientFormsViewer, formId: string) {
    return withTenant(this.db, agencyId, (tx) =>
      tx
        .select({
          id: formAnswerFiles.id,
          questionId: formAnswerFiles.questionId,
          name: formAnswerFiles.name,
        })
        .from(formAnswerFiles)
        .where(
          and(
            eq(formAnswerFiles.formId, formId),
            eq(formAnswerFiles.uploadedByUserId, viewer.id),
            isNull(formAnswerFiles.responseId),
          ),
        ),
    );
  }

  /** Whether that question of a waiting form takes a file from this viewer. */
  async takesFile(
    agencyId: string,
    viewer: ClientFormsViewer,
    formId: string,
    questionId: string,
  ): Promise<boolean> {
    return withTenant(this.db, agencyId, async (tx) => {
      const [question] = await tx
        .select({ id: formQuestions.id })
        .from(formQuestions)
        .innerJoin(forms, eq(forms.id, formQuestions.formId))
        .where(
          and(
            eq(formQuestions.id, questionId),
            eq(formQuestions.formId, formId),
            eq(formQuestions.type, "file"),
            eq(forms.status, "with_client"),
            releasedTo(viewer),
          ),
        );
      return Boolean(question);
    });
  }

  /** One waiting file per person and question: the last one wins. Returns the replaced file's key. */
  async replace(
    agencyId: string,
    viewer: ClientFormsViewer,
    at: { formId: string; questionId: string },
    file: NewAnswerFile,
  ): Promise<{ id: string; replacedKey: string | null }> {
    return withTenant(this.db, agencyId, async (tx) => {
      const [replaced] = await tx
        .delete(formAnswerFiles)
        .where(
          and(
            eq(formAnswerFiles.questionId, at.questionId),
            eq(formAnswerFiles.uploadedByUserId, viewer.id),
            isNull(formAnswerFiles.responseId),
          ),
        )
        .returning({ key: formAnswerFiles.storageKey });
      const [row] = await tx
        .insert(formAnswerFiles)
        .values({ ...file, ...at, agencyId, uploadedByUserId: viewer.id })
        .returning({ id: formAnswerFiles.id });
      return { id: row!.id, replacedKey: replaced?.key ?? null };
    });
  }

  /** A file that was sent with the answers, for one of the company's people. */
  async findSent(
    agencyId: string,
    viewer: ClientFormsViewer,
    formId: string,
    fileId: string,
  ): Promise<AnswerFileRow | null> {
    return withTenant(this.db, agencyId, async (tx) => {
      const [row] = await tx
        .select({ file: formAnswerFiles })
        .from(formAnswerFiles)
        .innerJoin(forms, eq(forms.id, formAnswerFiles.formId))
        .where(
          and(
            eq(formAnswerFiles.id, fileId),
            eq(formAnswerFiles.formId, formId),
            isNotNull(formAnswerFiles.responseId),
            releasedTo(viewer),
          ),
        );
      return row?.file ?? null;
    });
  }
}
