import { Inject, Injectable } from "@nestjs/common";
import type { CreateForm, FormStatus, UpdateForm } from "@cpsdesk/contracts";
import {
  and,
  clientAccounts,
  eq,
  formAnswerFiles,
  formDrafts,
  forms,
  inArray,
  recordAudit,
  sql,
  withTenant,
  type Actor,
  type Db,
  type TenantTx,
} from "@cpsdesk/db";
import { DB } from "../../../core/database/database.module";
import { clientLocked, formChanged } from "../form-errors";
import { OPEN_STATUSES } from "../form-rules";
import { saveSections } from "../form-structure.repository";
import type { StaffFormsViewer } from "../forms-viewer";

type FormRow = typeof forms.$inferSelect;

/** Creating, editing and withdrawing forms, and deciding on them. */
@Injectable()
export class FormWritesRepository {
  constructor(@Inject(DB) private readonly db: Db) {}

  /** Null when the client isn't one the viewer may build for. */
  async create(
    agencyId: string,
    viewer: StaffFormsViewer,
    input: CreateForm,
    status: FormStatus,
    actor: Actor,
  ): Promise<string | null> {
    return withTenant(this.db, agencyId, async (tx) => {
      if (!(await buildsFor(tx, viewer, input.clientId))) return null;
      const [row] = await tx
        .insert(forms)
        .values({
          agencyId,
          clientAccountId: input.clientId,
          authorUserId: viewer.id,
          title: input.title,
          description: input.description,
          status,
          releasedAt: status === "with_client" ? new Date() : null,
        })
        .returning({ id: forms.id });
      await saveSections(tx, agencyId, row!.id, input.sections);
      await recordAudit(tx, agencyId, actor, {
        action: "form.created",
        targetType: "form",
        targetId: row!.id,
        after: { title: input.title, clientId: input.clientId, status },
      });
      return row!.id;
    });
  }

  /**
   * Null when the new client isn't one the viewer may build for. Otherwise the
   * keys of files whose question is gone, to erase after the commit.
   */
  async update(
    agencyId: string,
    viewer: StaffFormsViewer,
    id: string,
    input: UpdateForm,
    status: FormStatus,
    actor: Actor,
  ): Promise<string[] | null> {
    return withTenant(this.db, agencyId, async (tx) => {
      const before = await lockOpen(tx, id, input.version);
      if (before.clientAccountId !== input.clientId) {
        if (before.releasedAt) throw clientLocked();
        if (!(await buildsFor(tx, viewer, input.clientId))) return null;
      }
      await tx
        .update(forms)
        .set({
          clientAccountId: input.clientId,
          title: input.title,
          description: input.description,
          reviewNote: null,
          ...movedTo(before, status),
        })
        .where(eq(forms.id, id));
      const orphanedKeys = await saveSections(tx, agencyId, id, input.sections);
      await recordAudit(tx, agencyId, actor, {
        action: "form.updated",
        targetType: "form",
        targetId: id,
        before: { title: before.title, status: before.status },
        after: { title: input.title, status },
      });
      return orphanedKeys;
    });
  }

  async decide(
    agencyId: string,
    id: string,
    version: number,
    decision: { status: "with_client" | "returned"; note: string | null },
    actor: Actor,
  ): Promise<void> {
    await withTenant(this.db, agencyId, async (tx) => {
      const before = await lockOpen(tx, id, version);
      if (before.status !== "review") throw formChanged();
      await tx
        .update(forms)
        .set({ reviewNote: decision.note, ...movedTo(before, decision.status) })
        .where(eq(forms.id, id));
      await recordAudit(tx, agencyId, actor, {
        action: decision.status === "returned" ? "form.returned" : "form.approved",
        targetType: "form",
        targetId: id,
        before: { status: before.status },
        after: decision,
      });
    });
  }

  /** Kept for the record; unfinished answers go. Returns the keys of files never sent. */
  async withdraw(agencyId: string, id: string, version: number, actor: Actor): Promise<string[]> {
    return withTenant(this.db, agencyId, async (tx) => {
      const before = await lockOpen(tx, id, version);
      await tx.update(forms).set(movedTo(before, "withdrawn")).where(eq(forms.id, id));
      await tx.delete(formDrafts).where(eq(formDrafts.formId, id));
      const files = await tx
        .delete(formAnswerFiles)
        .where(eq(formAnswerFiles.formId, id))
        .returning({ key: formAnswerFiles.storageKey });
      await recordAudit(tx, agencyId, actor, {
        action: "form.withdrawn",
        targetType: "form",
        targetId: id,
        before: { status: before.status },
      });
      return files.map((file) => file.key);
    });
  }
}

/** The form, locked, as the person saw it and still unanswered. */
async function lockOpen(tx: TenantTx, id: string, version: number): Promise<FormRow> {
  const [form] = await tx
    .select()
    .from(forms)
    .where(
      and(eq(forms.id, id), eq(forms.version, version), inArray(forms.status, [...OPEN_STATUSES])),
    )
    .for("update");
  if (!form) throw formChanged();
  return form;
}

function movedTo(before: FormRow, status: FormStatus) {
  const now = new Date();
  return {
    status,
    version: before.version + 1,
    statusSince: before.status === status ? before.statusSince : now,
    releasedAt: before.releasedAt ?? (status === "with_client" ? now : null),
  };
}

async function buildsFor(
  tx: TenantTx,
  viewer: StaffFormsViewer,
  clientId: string,
): Promise<boolean> {
  const inScope = viewer.seesAllClients
    ? undefined
    : sql`exists (select 1 from client_staff cs
        where cs.client_account_id = "client_accounts"."id" and cs.user_id = ${viewer.id})`;
  const [client] = await tx
    .select({ id: clientAccounts.id })
    .from(clientAccounts)
    .where(and(eq(clientAccounts.id, clientId), inScope));
  return Boolean(client);
}
