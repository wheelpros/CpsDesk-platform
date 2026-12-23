import { Injectable, type OnModuleInit } from "@nestjs/common";
import { runDaily } from "../../../core/jobs/daily-job";
import { DelayedJobs } from "../../../core/jobs/delayed-jobs";
import { AuditRetentionRepository } from "./audit-retention.repository";

/** Clears change history older than the 12 months Tracking keeps, once a day. */
@Injectable()
export class AuditRetentionService implements OnModuleInit {
  constructor(
    private readonly jobs: DelayedJobs,
    private readonly events: AuditRetentionRepository,
  ) {}

  async onModuleInit(): Promise<void> {
    await runDaily(this.jobs, "audit-retention", () => this.run());
  }

  async run(): Promise<void> {
    for (const agencyId of await this.events.agencyIds()) {
      await this.events.removeOld(agencyId);
    }
  }
}
