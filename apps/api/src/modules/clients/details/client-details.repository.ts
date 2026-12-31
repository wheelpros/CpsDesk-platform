import { Inject, Injectable } from "@nestjs/common";
import type { UpdateClientDetails } from "@cpsdesk/contracts";
import {
  and,
  clientAccounts,
  clientNotes,
  contracts,
  count,
  eq,
  formAnswerFiles,
  forms,
  projects,
  recordAudit,
  storedFiles,
  users,
  withTenant,
  type Actor,
  type Db,
} from "@cpsdesk/db";
import { DB } from "../../../core/database/database.module";

export type DeleteOutcome =
  { kind: "deleted"; fileKeys: string[] } | { kind: "changed" } | { kind: "gone" };

/** A client's editable details, the private notes about it, and deleting it. */
@Injectable()
export class ClientDetailsRepository {
  constructor(@Inject(DB) private readonly db: Db) {}

  async update(
    agencyId: string,
    accountId: string,
    input: UpdateClientDetails,
    actor: Actor,
  ): Promise<void> {
    await withTenant(this.db, agencyId, async (tx) => {
      const [before] = await tx
        .select()
        .from(clientAccounts)
        .where(eq(clientAccounts.id, accountId))
        .for("update");
      if (!before) return;
      const { company, ...fields } = input;
      await tx
        .update(clientAccounts)
        .set({ ...fields, name: company })
        .where(eq(clientAccounts.id, accountId));
      await recordAudit(tx, agencyId, actor, {
        action: "client.details_updated",
        targetType: "client_account",
        targetId: accountId,
        before: {
          company: before.name,
          legalName: before.legalName,
          phone: before.phone,
          whatsapp: before.whatsapp,
          website: before.website,
          description: before.description,
        },
        after: { legalName: before.legalName, ...input },
      });
    });
  }

  async noteOf(agencyId: string, accountId: string, authorId: string): Promise<string | null> {
    return (await this.noteSnapshot(agencyId, accountId, authorId))?.body ?? null;
  }

  async noteSnapshot(agencyId: string, accountId: string, authorId: string) {
    const rows = await withTenant(this.db, agencyId, (tx) =>
      tx
        .select({ body: clientNotes.body, updatedAt: clientNotes.updatedAt })
        .from(clientNotes)
        .where(
          and(eq(clientNotes.clientAccountId, accountId), eq(clientNotes.authorUserId, authorId)),
        ),
    );
    return rows[0] ?? null;
  }

  /** An empty note removes the row. The audit records that a note changed, never what it says. */
  async saveNote(
    agencyId: string,
    accountId: string,
    authorId: string,
    body: string,
    actor: Actor,
  ): Promise<void> {
    await withTenant(this.db, agencyId, async (tx) => {
      const mine = and(
        eq(clientNotes.clientAccountId, accountId),
        eq(clientNotes.authorUserId, authorId),
      );
      if (body.trim() === "") {
        await tx.delete(clientNotes).where(mine);
      } else {
        await tx
          .insert(clientNotes)
          .values({ agencyId, clientAccountId: accountId, authorUserId: authorId, body })
          .onConflictDoUpdate({
            target: [clientNotes.agencyId, clientNotes.clientAccountId, clientNotes.authorUserId],
            set: { body, updatedAt: new Date() },
          });
      }
      await recordAudit(tx, agencyId, actor, {
        action: "client.note_saved",
        targetType: "client_account",
        targetId: accountId,
        after: { length: body.trim() === "" ? 0 : body.length },
      });
    });
  }

  /**
   * Erases the client and everything hanging off it (people, their sessions
   * and links, photos, staff team, notes, projects, forms, contracts) in one transaction. The audit event
   * stays. Refuses when the owner is no longer who the page showed.
   */
  async delete(
    agencyId: string,
    accountId: string,
    expectedOwnerEmail: string | null,
    actor: Actor,
  ): Promise<DeleteOutcome> {
    return withTenant(this.db, agencyId, async (tx) => {
      const [found] = await tx
        .select({ account: clientAccounts, ownerEmail: users.email })
        .from(clientAccounts)
        .leftJoin(users, eq(users.id, clientAccounts.ownerUserId))
        .where(eq(clientAccounts.id, accountId))
        .for("update", { of: clientAccounts });
      if (!found) return { kind: "gone" };
      if (
        (found.ownerEmail?.toLowerCase() ?? null) !== (expectedOwnerEmail?.toLowerCase() ?? null)
      ) {
        return { kind: "changed" };
      }
      const [people] = await tx
        .select({ n: count() })
        .from(users)
        .where(eq(users.clientAccountId, accountId));
      // Its projects, forms and contracts go with it; their stored objects are erased once this commits.
      const files = await tx
        .select({ key: storedFiles.storageKey })
        .from(storedFiles)
        .innerJoin(projects, eq(projects.id, storedFiles.projectId))
        .where(eq(projects.clientAccountId, accountId));
      const answerFiles = await tx
        .select({ key: formAnswerFiles.storageKey })
        .from(formAnswerFiles)
        .innerJoin(forms, eq(forms.id, formAnswerFiles.formId))
        .where(eq(forms.clientAccountId, accountId));
      const contractFiles = await tx
        .select({ key: contracts.fileStorageKey })
        .from(contracts)
        .where(eq(contracts.clientAccountId, accountId));
      await tx.delete(clientAccounts).where(eq(clientAccounts.id, accountId));
      await recordAudit(tx, agencyId, actor, {
        action: "client.deleted",
        targetType: "client_account",
        targetId: accountId,
        label: found.account.name,
        clientAccountId: accountId,
        before: { company: found.account.name, owner: found.ownerEmail, people: people!.n },
      });
      const fileKeys = [...files, ...answerFiles, ...contractFiles].flatMap(({ key }) => key ?? []);
      return { kind: "deleted", fileKeys };
    });
  }
}
