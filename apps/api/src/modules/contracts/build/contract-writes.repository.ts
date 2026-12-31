import { Inject, Injectable } from "@nestjs/common";
import type { ContractDraft, CorrectContract, UpdateContract } from "@cpsdesk/contracts";
import {
  and,
  clientAccounts,
  contracts,
  eq,
  recordAudit,
  sql,
  withTenant,
  type Actor,
  type Db,
  type TenantTx,
} from "@cpsdesk/db";
import type { UserRow } from "../../../core/auth/sessions/sessions.repository";
import { DB } from "../../../core/database/database.module";
import { clientLocked, contractChanged } from "../contract-errors";
import { EDITABLE_STATUSES } from "../contract-rules";
import { clientInReach } from "../contract-scope";
import type { StaffContractsViewer } from "../contracts-viewer";
import { addEvent, lockContract, type ContractRow } from "../records/contract-records.repository";

type NewContract = Omit<
  typeof contracts.$inferInsert,
  "id" | "agencyId" | "number" | "authorUserId"
>;

/** Who is writing: what they may reach, and the name their contract's history keeps. */
export interface ContractAuthor {
  viewer: StaffContractsViewer;
  user: UserRow;
  actor: Actor;
}

/** Making, writing and deleting contracts before they are signed here. Paper was signed before it came. */
@Injectable()
export class ContractWritesRepository {
  constructor(@Inject(DB) private readonly db: Db) {}

  /** Null when the client isn't one the viewer may make contracts for. */
  async create(
    agencyId: string,
    contract: NewContract,
    { viewer, user, actor }: ContractAuthor,
  ): Promise<string | null> {
    const uploaded = contract.source !== "written";
    return withTenant(this.db, agencyId, async (tx) => {
      if (!(await reaches(tx, viewer, contract.clientAccountId))) return null;
      const [row] = await tx
        .insert(contracts)
        .values({
          ...contract,
          agencyId,
          authorUserId: viewer.id,
          number: await nextNumber(tx, agencyId),
        })
        .returning();
      await addEvent(tx, row!, { kind: uploaded ? "uploaded" : "created", by: user });
      await recordAudit(tx, agencyId, actor, {
        action: uploaded ? "contract.uploaded" : "contract.created",
        targetType: "contract",
        targetId: row!.id,
        after: { title: row!.title, status: row!.status, name: row!.fileName },
      });
      return row!.id;
    });
  }

  /**
   * Null when the new client isn't one the viewer may make contracts for. Not
   * in the audit trail: a draft saves itself as it is written, and what counts
   * is recorded when it is sent.
   */
  async update(
    agencyId: string,
    viewer: StaffContractsViewer,
    id: string,
    { version, ...draft }: UpdateContract,
  ): Promise<number | null> {
    return withTenant(this.db, agencyId, async (tx) => {
      const before = await lockContract(tx, { id, version }, EDITABLE_STATUSES);
      if (before.clientAccountId !== draft.clientId) {
        if (before.releasedAt) throw clientLocked();
        if (!(await reaches(tx, viewer, draft.clientId))) return null;
      }
      await tx
        .update(contracts)
        .set({ ...columnsOf(draft), version: before.version + 1, updatedAt: new Date() })
        .where(eq(contracts.id, id));
      return before.version + 1;
    });
  }

  /** Swaps the PDF of a contract still being prepared. The old one's key, to erase after the commit. */
  async replaceFile(
    agencyId: string,
    { id, version }: { id: string; version: number },
    file: ContractFileColumns,
    actor: Actor,
  ): Promise<string | null> {
    return withTenant(this.db, agencyId, async (tx) => {
      const before = await lockContract(tx, { id, version }, EDITABLE_STATUSES);
      await tx
        .update(contracts)
        .set({ ...file, version: before.version + 1, updatedAt: new Date() })
        .where(eq(contracts.id, id));
      await recordAudit(tx, agencyId, actor, {
        action: "contract.file_replaced",
        targetType: "contract",
        targetId: id,
        before: { name: before.fileName },
        after: { name: file.fileName },
      });
      return before.fileStorageKey;
    });
  }

  /** Changes what is known about a paper contract, with the reminder due again for a new last day. */
  async correct(
    agencyId: string,
    id: string,
    { version, price, ...about }: CorrectContract,
    { user, actor }: Pick<ContractAuthor, "user" | "actor">,
  ): Promise<void> {
    await withTenant(this.db, agencyId, async (tx) => {
      const before = await lockContract(tx, { id, version }, ["signed"]);
      if (before.source !== "paper") throw contractChanged();
      const { wording } = before;
      const [after] = await tx
        .update(contracts)
        .set({
          ...about,
          wording: { ...wording, fields: { ...wording.fields, price } },
          version: before.version + 1,
          updatedAt: new Date(),
          ...(about.endsOn !== before.endsOn && { remindedAt: null }),
        })
        .where(eq(contracts.id, id))
        .returning();
      await addEvent(tx, before, { kind: "corrected", by: user });
      await recordAudit(tx, agencyId, actor, {
        action: "contract.corrected",
        targetType: "contract",
        targetId: id,
        before: detailsOf(before),
        after: detailsOf(after!),
      });
    });
  }

  /** The keys of its files, to erase after the commit. */
  async delete(agencyId: string, id: string, version: number, actor: Actor): Promise<string[]> {
    return withTenant(this.db, agencyId, async (tx) => {
      const contract = await lockContract(tx, { id, version }, ["draft", "signed"]);
      if (contract.status === "signed" && contract.source !== "paper") throw contractChanged();
      const [client] = await tx
        .select({ name: clientAccounts.name })
        .from(clientAccounts)
        .where(eq(clientAccounts.id, contract.clientAccountId));
      await tx.delete(contracts).where(eq(contracts.id, id));
      await recordAudit(tx, agencyId, actor, {
        action: "contract.deleted",
        targetType: "contract",
        targetId: id,
        label: contract.title,
        clientAccountId: contract.clientAccountId,
        before: { title: contract.title, status: contract.status, company: client!.name },
      });
      return contract.fileStorageKey ? [contract.fileStorageKey] : [];
    });
  }
}

export type ContractFileColumns = Pick<
  ContractRow,
  "fileName" | "fileSizeBytes" | "fileSha256" | "fileStorageKey"
>;

export const columnsOf = ({ clientId, text, ...draft }: ContractDraft) => ({
  ...draft,
  clientAccountId: clientId,
  wording: text,
});

const detailsOf = ({ title, startsOn, endsOn, wording }: ContractRow) => ({
  title,
  price: wording.fields.price ?? "",
  startsOn,
  endsOn,
});

async function reaches(tx: TenantTx, viewer: StaffContractsViewer, clientId: string) {
  const [client] = await tx
    .select({ id: clientAccounts.id })
    .from(clientAccounts)
    .where(and(eq(clientAccounts.id, clientId), clientInReach(viewer)));
  return Boolean(client);
}

/** One at a time in an agency, so two new contracts never take the same number. */
async function nextNumber(tx: TenantTx, agencyId: string): Promise<number> {
  await tx.execute(sql`select pg_advisory_xact_lock(hashtext('contracts'), hashtext(${agencyId}))`);
  const [last] = await tx
    .select({ number: sql<number>`coalesce(max(${contracts.number}), 0)` })
    .from(contracts);
  return last!.number + 1;
}
