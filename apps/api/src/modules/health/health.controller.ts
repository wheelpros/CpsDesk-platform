import { Controller, Get } from "@nestjs/common";
import type { Health } from "@cpsdesk/contracts";
import { Public } from "../../core/auth/auth.guard";
import { NoTenant } from "../../core/tenancy/tenant.guard";
import { HealthService } from "./health.service";

@Controller("health")
@NoTenant()
@Public()
export class HealthController {
  constructor(private readonly health: HealthService) {}

  @Get()
  check(): Promise<Health> {
    return this.health.check();
  }
}
