import { Inject, Injectable } from "@nestjs/common";
import type { Db } from "@cpsdesk/db";
import { DB } from "../../../../core/database/database.module";
import { ApprovalFlow } from "../../../approvals/approval-flow.repository";
import { phaseApprovalStore } from "./phase-approval-store.repository";

/** A phase's approval: the shared flow, over the phases' own tables. */
@Injectable()
export class PhaseApprovalRepository extends ApprovalFlow {
  constructor(@Inject(DB) db: Db) {
    super(db, phaseApprovalStore);
  }
}
