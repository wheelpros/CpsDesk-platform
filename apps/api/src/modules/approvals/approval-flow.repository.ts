import type { AnswerApproval, ApprovalState } from "@cpsdesk/contracts";
import { recordAudit, withTenant, type Actor, type Db, type TenantTx } from "@cpsdesk/db";
import type { ApprovalOutcome } from "./approval-outcome";

/** The post or phase being approved, as it stands once locked. */
export interface ApprovalItem {
  version: number;
  approval: ApprovalState | null;
  approvalBefore: ApprovalState | null;
  /** A public post has nobody to ask. */
  hasClient: boolean;
}

export interface NewRound {
  agencyId: string;
  askedBy: string | null;
  askedUserId: string | null;
  note: string | null;
  itemVersion: number;
}

export interface OpenRound {
  id: string;
  revision: number;
}

export interface RoundEnd {
  outcome: "approved" | "changes_requested" | "withdrawn";
  answeredBy: string | null;
  comment: string | null;
}

/** Where one kind of item keeps its approval: posts and phases each have their own tables. */
export interface ApprovalStore {
  names: { action: "content" | "phase"; targetType: "content_post" | "phase" };
  lock(tx: TenantTx, itemId: string): Promise<ApprovalItem | null>;
  setApproval(
    tx: TenantTx,
    itemId: string,
    approval: Pick<ApprovalItem, "approval" | "approvalBefore">,
  ): Promise<void>;
  openRound(tx: TenantTx, itemId: string, round: NewRound): Promise<void>;
  /** The ask that waits for an answer. */
  currentRound(tx: TenantTx, itemId: string): Promise<OpenRound | null>;
  closeRound(tx: TenantTx, itemId: string, end: RoundEnd): Promise<void>;
  /** Shows the client the item as it is now, under a new revision. */
  reviseRound(tx: TenantTx, itemId: string): Promise<void>;
}

/**
 * Asking a client to approve something, taking the ask back, and the client's
 * answer. Each locks the item first, so two answers can't both win.
 */
export class ApprovalFlow {
  constructor(
    private readonly db: Db,
    private readonly store: ApprovalStore,
  ) {}

  ask(
    agencyId: string,
    itemId: string,
    { note, askedUserId }: Pick<NewRound, "note" | "askedUserId">,
    actor: Actor,
  ): Promise<ApprovalOutcome> {
    return withTenant(this.db, agencyId, async (tx) => {
      const item = await this.store.lock(tx, itemId);
      if (!item?.hasClient) return "gone";
      if (item.approval === "pending") return "conflict";
      await this.store.openRound(tx, itemId, {
        agencyId,
        askedBy: actor.userId,
        askedUserId,
        note,
        itemVersion: item.version,
      });
      await this.store.setApproval(tx, itemId, {
        approval: "pending",
        approvalBefore: item.approval,
      });
      await this.record(tx, agencyId, itemId, "approval_asked", actor);
      return "done";
    });
  }

  /** Puts approval back to what it was before the ask; the round stays as history. */
  withdraw(agencyId: string, itemId: string, actor: Actor): Promise<ApprovalOutcome> {
    return withTenant(this.db, agencyId, async (tx) => {
      const item = await this.store.lock(tx, itemId);
      if (!item) return "gone";
      if (item.approval !== "pending") return "conflict";
      const answeredBy = actor.userId;
      await this.store.closeRound(tx, itemId, { outcome: "withdrawn", answeredBy, comment: null });
      await this.store.setApproval(tx, itemId, {
        approval: item.approvalBefore,
        approvalBefore: null,
      });
      await this.record(tx, agencyId, itemId, "approval_withdrawn", actor);
      return "done";
    });
  }

  /**
   * The first answer wins; a later one finds nothing pending. An answer to
   * something the team has since changed doesn't count.
   */
  answer(
    agencyId: string,
    itemId: string,
    { answer, comment, roundId, revision }: AnswerApproval,
    actor: Actor,
  ): Promise<ApprovalOutcome> {
    return withTenant(this.db, agencyId, async (tx) => {
      const item = await this.store.lock(tx, itemId);
      if (!item) return "gone";
      if (item.approval !== "pending") return "conflict";
      const round = await this.store.currentRound(tx, itemId);
      if (round?.id !== roundId || round.revision !== revision) return "revised";
      const answeredBy = actor.userId;
      await this.store.closeRound(tx, itemId, { outcome: answer, answeredBy, comment });
      await this.store.setApproval(tx, itemId, { approval: answer, approvalBefore: null });
      await this.record(tx, agencyId, itemId, "approval_answered", actor, { answer });
      return "done";
    });
  }

  private record(
    tx: TenantTx,
    agencyId: string,
    itemId: string,
    what: "approval_asked" | "approval_withdrawn" | "approval_answered",
    actor: Actor,
    after?: { answer: AnswerApproval["answer"] },
  ) {
    const { action, targetType } = this.store.names;
    return recordAudit(tx, agencyId, actor, {
      action: `${action}.${what}`,
      targetType,
      targetId: itemId,
      after,
    });
  }
}

/**
 * Something the client reviews has changed. An approval no longer covers the
 * item; an ask that still waits stays open and shows the client the new version.
 */
export async function reviewedPartChanged(
  tx: TenantTx,
  store: ApprovalStore,
  itemId: string,
): Promise<void> {
  const item = await store.lock(tx, itemId);
  if (item?.approval === "pending") return store.reviseRound(tx, itemId);
  if (item?.approval !== "approved") return;
  await store.setApproval(tx, itemId, {
    approval: "edited",
    approvalBefore: item.approvalBefore,
  });
}
