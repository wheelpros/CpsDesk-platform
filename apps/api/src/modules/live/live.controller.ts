import { Controller, Sse, type MessageEvent } from "@nestjs/common";
import type { AgencyRow } from "@cpsdesk/db";
import type { Observable } from "rxjs";
import { CurrentSession } from "../../core/auth/auth.guard";
import type { ActiveSession } from "../../core/auth/sessions/session.service";
import { CurrentAgency } from "../../core/tenancy/tenant.guard";
import { LiveStreamService } from "./live-stream.service";

@Controller("live")
export class LiveController {
  constructor(private readonly live: LiveStreamService) {}

  /** One stream per open tab; events arrive as JSON in the data field. */
  @Sse("stream")
  stream(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() session: ActiveSession,
  ): Promise<Observable<MessageEvent>> {
    return this.live.open(agency.id, session.user);
  }
}
