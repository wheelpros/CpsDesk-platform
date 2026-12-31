import { Inject, Injectable } from "@nestjs/common";
import type { ContractSide, RequestContractChanges, SendContract } from "@cpsdesk/contracts";
import {
  and,
  contracts,
  contractSignatures,
  eq,
  recordAudit,
  withTenant,
  type Actor,
  type Db,
  type TenantTx,
} from "@cpsdesk/db";
import type { UserRow } from "../../../core/auth/sessions/sessions.repository";
import { DB } from "../../../core/database/database.module";
import { contractChanged } from "../contract-errors";
import { EDITABLE_STATUSES } from "../contract-rules";
import {
  addEvent,
  addSignature,
  clearSignatures,
  lockContract,
  type ContractRow,
} from "../records/contract-records.repository";

/** The person acting, and how the audit trail names them. */
interface Acting {
  user: UserRow;
  actor: Actor;
}

interface Signature extends Acting {
  side: ContractSide;
  version: number;
  fullName: string;
  jobTitle: string;
}

/** Sending a contract, taking it back and signing it. Each runs with the contract locked. */
@Injectable()
export class ContractSigningRepository {
  constructor(@Inject(DB) private readonly db: Db) {}

  /** Out to the client, with the sender's own signature when they give it with it. */
  async send(
    agencyId: string,
    id: string,
    input: Omit<SendContract, "jobTitle">,
    { user, actor }: Acting,
    signature: { signer: UserRow; jobTitle: string } | null,
  ) {
    await withTenant(this.db, agencyId, async (tx) => {
      const before = await lockContract(tx, { id, version: input.version }, EDITABLE_STATUSES);
      await clearSignatures(tx, id);
      await moveTo(tx, before, "waiting", {
        staffSignerUserId: input.staffSignerId,
        clientSignerUserId: input.clientSignerId,
        message: input.message,
        reminderDays: input.reminderDays,
        changesNote: null,
        releasedAt: before.releasedAt ?? new Date(),
        openedAt: null,
      });
      await addEvent(tx, before, { kind: "sent", by: user, note: input.message });
      if (signature) {
        const { name: fullName } = signature.signer;
        await addSignature(tx, before, { side: "agency", fullName, ...signature });
      }
      await recordChange(tx, before, "contract.sent", "waiting", actor);
    });
  }

  /** Back to a draft the client no longer sees, as long as they haven't signed it. */
  async takeBack(agencyId: string, id: string, version: number, { user, actor }: Acting) {
    await withTenant(this.db, agencyId, async (tx) => {
      const before = await lockUnsignedByClient(tx, id, version);
      await clearSignatures(tx, id);
      await moveTo(tx, before, "draft", { openedAt: null });
      await addEvent(tx, before, { kind: "taken_back", by: user });
      await recordChange(tx, before, "contract.taken_back", "draft", actor);
    });
  }

  /** Whether that was the last signature it needed. */
  async sign(agencyId: string, id: string, signature: Signature): Promise<boolean> {
    const { side, version, user, actor, fullName, jobTitle } = signature;
    return withTenant(this.db, agencyId, async (tx) => {
      const before = await lockContract(tx, { id, version }, ["waiting"]);
      const signed = await sidesOf(tx, id);
      if (signed.includes(side)) throw contractChanged();
      await addSignature(tx, before, { side, signer: user, fullName, jobTitle });
      const complete = signed.length === 1;
      const status = complete ? "signed" : "waiting";
      await moveTo(tx, before, status, {});
      await recordChange(tx, before, "contract.signed", status, actor, { name: fullName });
      return complete;
    });
  }

  /** The client wants something changed, so nobody has signed the text as it will be. */
  async requestChanges(
    agencyId: string,
    id: string,
    { version, note }: RequestContractChanges,
    { user, actor }: Acting,
  ) {
    await withTenant(this.db, agencyId, async (tx) => {
      const before = await lockUnsignedByClient(tx, id, version);
      await clearSignatures(tx, id);
      await moveTo(tx, before, "changes", { changesNote: note });
      await addEvent(tx, before, { kind: "changes_requested", by: user, note });
      await recordChange(tx, before, "contract.changes_requested", "changes", actor);
    });
  }
}

async function sidesOf(tx: TenantTx, contractId: string): Promise<ContractSide[]> {
  const rows = await tx
    .select({ side: contractSignatures.side })
    .from(contractSignatures)
    .where(eq(contractSignatures.contractId, contractId));
  return rows.map((row) => row.side);
}

async function lockUnsignedByClient(tx: TenantTx, id: string, version: number) {
  const contract = await lockContract(tx, { id, version }, ["waiting"]);
  if ((await sidesOf(tx, id)).includes("client")) throw contractChanged();
  return contract;
}

type Status = ContractRow["status"];

/** Every move counts as a change, so an action on the version before it is refused. */
async function moveTo(
  tx: TenantTx,
  before: ContractRow,
  status: Status,
  changes: Partial<typeof contracts.$inferInsert>,
): Promise<void> {
  await tx
    .update(contracts)
    .set({ ...changes, status, version: before.version + 1, updatedAt: new Date() })
    .where(and(eq(contracts.id, before.id), eq(contracts.agencyId, before.agencyId)));
}

const recordChange = (
  tx: TenantTx,
  before: ContractRow,
  action:
    "contract.sent" | "contract.taken_back" | "contract.signed" | "contract.changes_requested",
  status: Status,
  actor: Actor,
  extra: { name?: string } = {},
) =>
  recordAudit(tx, before.agencyId, actor, {
    action,
    targetType: "contract",
    targetId: before.id,
    before: { status: before.status },
    after: { status, ...extra },
  });
