import { Injectable } from "@nestjs/common";
import { trackingInput, trackingOutput, activityPage, aiActivityInput } from "@cpsdesk/contracts";
import { readTool } from "../mcp/registry/read-tool";
import { ActivityService } from "../mcp/activity/activity.service";
import { AuditService } from "./audit.service";

@Injectable()
export class TrackingReads {
  constructor(
    private readonly audit: AuditService,
    private readonly history: ActivityService,
  ) {}
  tools() {
    return [
      readTool(
        "get_tracking",
        "List agency Tracking events without change values or target details.",
        trackingInput,
        trackingOutput,
        (p, q) => this.audit.page({ id: p.agencyId, timeZone: p.timeZone }, q),
      ),
      readTool(
        "get_ai_activity",
        "List agency connected app calls and outcomes without arguments or replies.",
        aiActivityInput,
        activityPage,
        (p, q) => this.history.list(p.agencyId, q),
      ),
    ];
  }
}
