import { Controller, Get, ServiceUnavailableException } from "@nestjs/common";
import type { Health } from "@cpsdesk/contracts";
import { Public } from "../../core/auth/auth.guard";
import { NoTenant } from "../../core/tenancy/tenant.guard";
import { HealthService } from "./health.service";

@Controller("health")
@NoTenant()
@Public()
export class HealthController {
  constructor(private readonly health: HealthService) {}

  /** The process is alive, so it answers 200 even when the database is down. */
  @Get()
  check(): Promise<Health> {
    return this.health.check();
  }

  /** For uptime checks that read only the status: 503 when agencies can't be served. */
  @Get("ready")
  async ready(): Promise<Health> {
    const health = await this.health.check();
    if (health.database !== "up") throw new ServiceUnavailableException();
    return health;
  }
}
