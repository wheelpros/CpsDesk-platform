import { Injectable, type OnModuleInit } from "@nestjs/common";
import { DelayedJobs } from "../../../core/jobs/delayed-jobs";
import { GoingLiveSchedule } from "../../../core/jobs/going-live-schedule";
import { ContractNotifier } from "../notify/contract-notifier";
import { ContractEndingRepository } from "./contract-ending.repository";

/**
 * Reminds the team, once, before a signed contract ends. Looked for once a
 * day, as the soonest reminder is on the morning after the last signature.
 */
@Injectable()
export class ContractEndingService implements OnModuleInit {
  private readonly schedule: GoingLiveSchedule;

  constructor(
    jobs: DelayedJobs,
    private readonly contracts: ContractEndingRepository,
    private readonly notifier: ContractNotifier,
  ) {
    this.schedule = new GoingLiveSchedule(jobs, "contract-ending", {
      agencyIds: () => contracts.agencyIds(),
      waiting: (agencyId, _from, until) => contracts.waiting(agencyId, until),
      announce: (agencyId, id) => this.remind(agencyId, id),
    });
  }

  onModuleInit(): Promise<void> {
    return this.schedule.start();
  }

  async remind(agencyId: string, contractId: string): Promise<void> {
    if (await this.contracts.claim(agencyId, contractId)) {
      await this.notifier.ending(agencyId, contractId);
    }
  }
}
