import { Inject, Injectable } from "@nestjs/common";
import {
  and,
  clientAccounts,
  eq,
  formAnswerFiles,
  forms,
  recordAudit,
  withTenant,
  type Actor,
  type Db,
} from "@cpsdesk/db";
import { DB } from "../../../core/database/database.module";
import { formChanged } from "../form-errors";

/** Removes a form for good, with its questions, drafts, answers and files. */
@Injectable()
export class FormDeletionRepository {
  constructor(@Inject(DB) private readonly db: Db) {}

  /** The keys of its files, to erase after the commit. Refused if it changed since the version seen. */
  async delete(agencyId: string, id: string, version: number, actor: Actor): Promise<string[]> {
    return withTenant(this.db, agencyId, async (tx) => {
      const [form] = await tx
        .select({ title: forms.title, status: forms.status, company: clientAccounts.name })
        .from(forms)
        .innerJoin(clientAccounts, eq(clientAccounts.id, forms.clientAccountId))
        .where(and(eq(forms.id, id), eq(forms.version, version)))
        .for("update", { of: forms });
      if (!form) throw formChanged();
      const files = await tx
        .select({ key: formAnswerFiles.storageKey })
        .from(formAnswerFiles)
        .where(eq(formAnswerFiles.formId, id));
      await tx.delete(forms).where(eq(forms.id, id));
      await recordAudit(tx, agencyId, actor, {
        action: "form.deleted",
        targetType: "form",
        targetId: id,
        label: form.title,
        before: form,
      });
      return files.map((file) => file.key);
    });
  }
}
