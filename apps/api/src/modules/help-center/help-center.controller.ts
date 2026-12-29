import { Controller, Get } from "@nestjs/common";
import type { HelpArticleList } from "@cpsdesk/contracts";
import type { AgencyRow } from "@cpsdesk/db";
import { CurrentAgency } from "../../core/tenancy/tenant.guard";
import { HelpCenterService } from "./help-center.service";

/** The Help Center as clients read it. */
@Controller("help-center")
export class HelpCenterController {
  constructor(private readonly helpCenter: HelpCenterService) {}

  @Get()
  list(@CurrentAgency() agency: AgencyRow): Promise<HelpArticleList> {
    return this.helpCenter.listArticles(agency.id);
  }
}
