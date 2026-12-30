import type { ContractEvent, ContractSide, ContractSignature } from "@cpsdesk/contracts";
import {
  and,
  asc,
  contractEvents,
  contracts,
  contractSignatures,
  desc,
  eq,
  inArray,
  type TenantTx,
} from "@cpsdesk/db";
import type { UserRow } from "../../../core/auth/sessions/sessions.repository";
import { contractChanged } from "../contract-errors";

export type ContractRow = typeof contracts.$inferSelect;

/** The contract, locked, as the person saw it and still where their action expects it. */
export async function lockContract(
  tx: TenantTx,
  { id, version }: { id: string; version: number },
  statuses: readonly ContractRow["status"][],
): Promise<ContractRow> {
  const [contract] = await tx
    .select()
    .from(contracts)
    .where(
      and(
        eq(contracts.id, id),
        eq(contracts.version, version),
        inArray(contracts.status, [...statuses]),
      ),
    )
    .for("update");
  if (!contract) throw contractChanged();
  return contract;
}

export async function addEvent(
  tx: TenantTx,
  contract: Pick<ContractRow, "id" | "agencyId">,
  event: { kind: ContractEvent["kind"]; by: Pick<UserRow, "name">; note?: string | null },
): Promise<void> {
  await tx.insert(contractEvents).values({
    agencyId: contract.agencyId,
    contractId: contract.id,
    kind: event.kind,
    byName: event.by.name,
    note: event.note ?? null,
  });
}

/** The newest first. */
export async function historyOf(tx: TenantTx, contractId: string): Promise<ContractEvent[]> {
  const rows = await tx
    .select()
    .from(contractEvents)
    .where(eq(contractEvents.contractId, contractId))
    .orderBy(desc(contractEvents.createdAt), desc(contractEvents.id));
  return rows.map(({ kind, byName, note, createdAt }) => ({
    kind,
    by: byName,
    note,
    at: createdAt.toISOString(),
  }));
}

export async function signaturesOf(tx: TenantTx, contractId: string): Promise<ContractSignature[]> {
  const rows = await tx
    .select()
    .from(contractSignatures)
    .where(eq(contractSignatures.contractId, contractId))
    .orderBy(asc(contractSignatures.side));
  return rows.map(({ side, fullName, jobTitle, createdAt }) => ({
    side,
    name: fullName,
    jobTitle,
    signedAt: createdAt.toISOString(),
  }));
}

export async function addSignature(
  tx: TenantTx,
  contract: Pick<ContractRow, "id" | "agencyId">,
  signature: { side: ContractSide; signer: UserRow; fullName: string; jobTitle: string },
): Promise<void> {
  await tx.insert(contractSignatures).values({
    agencyId: contract.agencyId,
    contractId: contract.id,
    side: signature.side,
    signerUserId: signature.signer.id,
    signerEmail: signature.signer.email,
    fullName: signature.fullName,
    jobTitle: signature.jobTitle,
  });
  await addEvent(tx, contract, { kind: "signed", by: signature.signer });
}

/** The text is about to change, so nobody has signed it any more. */
export async function clearSignatures(tx: TenantTx, contractId: string): Promise<void> {
  await tx.delete(contractSignatures).where(eq(contractSignatures.contractId, contractId));
}
