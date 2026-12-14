import { Controller, Get, Header, Query, Req } from "@nestjs/common";
import { activityQuery, type ActivityQuery } from "@cpsdesk/contracts";
import type { ApiRequest } from "../../../core/http/api-request";
import { ZodPipe } from "../../../core/http/zod.pipe";
import { CurrentAgency } from "../../../core/tenancy/tenant.guard";
import type { AgencyRow } from "@cpsdesk/db";
import { OAuthService } from "../../oauth/oauth.service";
import { ActivityService } from "./activity.service";

@Controller()
export class ActivityController {
  constructor(
    private readonly oauth: OAuthService,
    private readonly activity: ActivityService,
  ) {}
  @Get("audit-events/ai/activity")
  @Header("Cache-Control", "no-store")
  all(
    @CurrentAgency() agency: AgencyRow,
    @Req() req: ApiRequest,
    @Query(new ZodPipe(activityQuery)) query: ActivityQuery,
  ) {
    this.oauth.checkHost(agency, req);
    return this.activity.page({ agencyId: agency.id, user: req.auth!.user }, query, false);
  }
  @Get("me/connected-apps/activity")
  @Header("Cache-Control", "no-store")
  mine(
    @CurrentAgency() agency: AgencyRow,
    @Req() req: ApiRequest,
    @Query(new ZodPipe(activityQuery)) query: ActivityQuery,
  ) {
    this.oauth.checkHost(agency, req);
    return this.activity.page({ agencyId: agency.id, user: req.auth!.user }, query, true);
  }
}
