import { Injectable, type OnModuleInit } from "@nestjs/common";
import { DelayedJobs } from "../../../core/jobs/delayed-jobs";
import { AuditRetentionRepository } from "./audit-retention.repository";

const QUEUE = "audit-retention";
const DAY_MS = 24 * 60 * 60 * 1000;

/** The next run's id: one a day, so several API nodes still run it once. */
const runId = (at: number) => `day-${new Date(at).toISOString().slice(0, 10)}`;

/**
 * Clears change history older than the 12 months Tracking keeps, once a day.
 * Each run schedules the next, and every API node schedules today's when it
 * starts, so the chain survives a restart.
 */
@Injectable()
export class AuditRetentionService implements OnModuleInit {
  constructor(
    private readonly jobs: DelayedJobs,
    private readonly events: AuditRetentionRepository,
  ) {}

  async onModuleInit(): Promise<void> {
    this.jobs.handle(QUEUE, () => this.run());
    await this.scheduleNext(Date.now());
  }

  async run(): Promise<void> {
    for (const agencyId of await this.events.agencyIds()) {
      await this.events.removeOld(agencyId);
    }
    await this.scheduleNext(Date.now() + DAY_MS);
  }

  private scheduleNext(at: number): Promise<void> {
    return this.jobs.schedule(QUEUE, runId(at), {}, Math.max(0, at - Date.now()));
  }
}
