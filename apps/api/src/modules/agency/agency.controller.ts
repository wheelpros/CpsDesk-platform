import { Controller, Get, Inject } from "@nestjs/common";
import { APP_CONFIG, googleConfig, type AppConfig } from "../../config";
import type { AgencyRow } from "@cpsdesk/db";
import type { Agency } from "@cpsdesk/contracts";
import { Public } from "../../core/auth/auth.guard";
import { CurrentAgency } from "../../core/tenancy/tenant.guard";

/** The public face of the agency this host belongs to: what the shell brands itself with. */
@Controller("agency")
@Public()
export class AgencyController {
  constructor(@Inject(APP_CONFIG) private readonly config: AppConfig) {}

  @Get()
  current(@CurrentAgency() agency: AgencyRow): Agency {
    const signInMethods: Agency["signInMethods"] = googleConfig(this.config)
      ? ["password", "google"]
      : ["password"];
    return { ...agency, signInMethods };
  }
}
