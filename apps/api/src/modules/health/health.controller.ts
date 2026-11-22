import { Controller, Get, Inject } from "@nestjs/common";
import { sql, type Db } from "@cpsdesk/db";
import type { Health } from "@cpsdesk/contracts";
import { DB } from "../../core/database/database.module";
import { Public } from "../../core/auth/auth.guard";
import { NoTenant } from "../../core/tenancy/tenant.guard";

@Controller("health")
@NoTenant()
@Public()
export class HealthController {
  constructor(@Inject(DB) private readonly db: Db) {}

  @Get()
  async check(): Promise<Health> {
    const database = await this.db.execute(sql`select 1`).then(
      () => "up" as const,
      () => "down" as const,
    );
    return { status: "ok", database };
  }
}
