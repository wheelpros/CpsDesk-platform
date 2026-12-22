import { Injectable, type OnModuleInit } from "@nestjs/common";
import { runDaily } from "../../jobs/daily-job";
import { DelayedJobs } from "../../jobs/delayed-jobs";
import { ExpiredRecordsRepository } from "./expired-records.repository";

const DAY_MS = 24 * 60 * 60 * 1000;
const daysAgo = (days: number) => new Date(Date.now() - days * DAY_MS);

/** Once a day, removes sign-in records that stopped being useful a while ago. */
@Injectable()
export class ExpiredRecordsService implements OnModuleInit {
  constructor(
    private readonly jobs: DelayedJobs,
    private readonly records: ExpiredRecordsRepository,
  ) {}

  async onModuleInit(): Promise<void> {
    await runDaily(this.jobs, "expired-sign-in-records", () => this.run());
  }

  async run(): Promise<void> {
    const before = {
      unfinishedSignIns: daysAgo(1),
      linksAndSessions: daysAgo(30),
      declinedSignUps: daysAgo(90),
      unseenBrowsers: daysAgo(365),
    };
    for (const agencyId of await this.records.agencyIds()) {
      await this.records.remove(agencyId, before);
    }
  }
}
