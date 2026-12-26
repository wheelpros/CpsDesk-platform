import { Inject, Injectable } from "@nestjs/common";
import type { Db } from "@cpsdesk/db";
import { DB } from "../../../core/database/database.module";
import { ApprovalFlow } from "../../approvals/approval-flow.repository";
import { postApprovalStore } from "./post-approval-store.repository";

/** A post's approval: the shared flow, over the posts' own tables. */
@Injectable()
export class ApprovalRepository extends ApprovalFlow {
  constructor(@Inject(DB) db: Db) {
    super(db, postApprovalStore);
  }
}
