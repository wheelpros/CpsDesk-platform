import { Inject, Injectable } from "@nestjs/common";
import {
  and,
  clientAccounts,
  contracts,
  eq,
  isNotNull,
  ne,
  recordAudit,
  withTenant,
  type Actor,
  type Db,
} from "@cpsdesk/db";
import { DB } from "../../../core/database/database.module";
import { listedFor, sentTo } from "../contract-scope";
import type { ContractsViewer } from "../contracts-viewer";

export interface StoredContractFile {
  contractId: string;
  name: string;
  storageKey: string;
}

@Injectable()
export class ContractContentRepository {
  constructor(@Inject(DB) private readonly db: Db) {}

  /** The PDF, for whoever may read it now: a client can't while the team is changing it. */
  async find(
    agencyId: string,
    viewer: ContractsViewer,
    id: string,
  ): Promise<StoredContractFile | null> {
    const readable =
      viewer.kind === "staff"
        ? listedFor(viewer)
        : and(sentTo(viewer), ne(contracts.status, "changes"));
    const [file] = await withTenant(this.db, agencyId, (tx) =>
      tx
        .select({ name: contracts.fileName, storageKey: contracts.fileStorageKey })
        .from(contracts)
        .innerJoin(clientAccounts, eq(clientAccounts.id, contracts.clientAccountId))
        .where(and(eq(contracts.id, id), isNotNull(contracts.fileStorageKey), readable)),
    );
    return file ? { contractId: id, name: file.name!, storageKey: file.storageKey! } : null;
  }

  async recordDownload(agencyId: string, file: StoredContractFile, actor: Actor): Promise<void> {
    await withTenant(this.db, agencyId, (tx) =>
      recordAudit(tx, agencyId, actor, {
        action: "contract.file_downloaded",
        targetType: "contract",
        targetId: file.contractId,
        after: { name: file.name },
      }),
    );
  }
}
