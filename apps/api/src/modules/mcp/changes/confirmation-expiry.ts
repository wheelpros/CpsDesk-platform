import { Injectable, type OnModuleInit } from "@nestjs/common";
import { DelayedJobs } from "../../../core/jobs/delayed-jobs";
import { ConfirmationRepository } from "./confirmation.repository";

const queue = "mcp-confirmation-expiry";
const minute = 60000;

/** No code or proposal enters Redis. Replicas share a cleanup job for each agency and minute. */
@Injectable()
export class ConfirmationExpiry implements OnModuleInit {
  constructor(
    private readonly jobs: DelayedJobs,
    private readonly records: ConfirmationRepository,
  ) {}
  async onModuleInit() {
    this.jobs.handle<{ agencyId: string }>(queue, ({ agencyId }) => this.records.prune(agencyId));
    // Recover work missed during downtime. A lost timer must not leave old proposals behind.
    this.jobs.handle("mcp-confirmation-recovery", async () => {
      await this.recover(Date.now() + 15 * minute);
      for (const id of await this.records.agencies()) await this.records.prune(id);
    });
    await this.recover(Date.now());
  }
  private recover(at: number) {
    return this.jobs.schedule(
      "mcp-confirmation-recovery",
      "sweep-" + Math.floor(at / (15 * minute)),
      {},
      Math.max(0, at - Date.now()),
    );
  }
  schedule(agencyId: string, expiry: string) {
    const at = Math.ceil(Date.parse(expiry) / minute) * minute;
    return this.jobs.schedule(
      queue,
      agencyId + "-" + at,
      { agencyId },
      Math.max(0, at - Date.now()),
    );
  }
}
