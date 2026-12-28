import { Inject, Injectable } from "@nestjs/common";
import { DEMO_COUNTERS, type DemoAllowance, type DemoCounter } from "@cpsdesk/contracts";
import type { AgencyRow, DemoCounts } from "@cpsdesk/db";
import { APP_CONFIG, type AppConfig } from "../../../config";
import { notFound } from "../../../core/http/not-found";
import { DemoCopiesRepository } from "../copies/copies.repository";
import { DemoCountsRepository } from "./demo-counts.repository";
import { demoLimitReached } from "./demo-errors";
import type { CountedDemoChange } from "./demo-rules";

/** How many items a visitor can still add and delete, for each page. */
@Injectable()
export class DemoCountsService {
  private readonly limits: Record<CountedDemoChange["count"], number>;

  constructor(
    private readonly counts: DemoCountsRepository,
    private readonly copies: DemoCopiesRepository,
    @Inject(APP_CONFIG) config: AppConfig,
  ) {
    this.limits = { added: config.DEMO_COPY_ADDITIONS, deleted: config.DEMO_COPY_DELETIONS };
  }

  async take(copyId: string, change: CountedDemoChange): Promise<void> {
    const isTaken = await this.counts.addOne(copyId, change, this.limits[change.count]);
    if (!isTaken) throw demoLimitReached();
  }

  giveBack(copyId: string, change: CountedDemoChange): Promise<void> {
    return this.counts.takeOneBack(copyId, change);
  }

  async left(agency: AgencyRow): Promise<DemoAllowance> {
    const copy = await this.copies.find(agency.id);
    if (!copy) throw notFound();
    const leftOf = (counts: DemoCounts, limit: number, counter: DemoCounter) =>
      Math.max(0, limit - (counts[counter] ?? 0));
    return Object.fromEntries(
      DEMO_COUNTERS.map((counter) => [
        counter,
        {
          additions: leftOf(copy.added, this.limits.added, counter),
          deletions: leftOf(copy.deleted, this.limits.deleted, counter),
        },
      ]),
    ) as DemoAllowance;
  }
}
