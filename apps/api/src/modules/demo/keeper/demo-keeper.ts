import { Logger } from "@nestjs/common";
import type { NestFastifyApplication } from "@nestjs/platform-fastify";
import {
  agencyBySubdomain,
  assertDemoCopy,
  forgetDeletedLink,
  linksToClear,
  makeDemoCopy,
  markLinkFailed,
  markLinkReady,
  nextLinkToMake,
  onlyOneKeeper,
  removeDemoCopy,
  sampleSets,
  syncDemoCopies,
  type Db,
  type DemoLinkWork,
} from "@cpsdesk/db";
import type { AppConfig } from "../../../config";
import { newToken } from "../../../core/auth/tokens";
import { StorageService } from "../../../core/storage/storage.service";
import { seedShowcase } from "../../../showcase/seed-showcase";

const SYNC_EVERY_MS = 60_000;
/** A moment without memory or storage shouldn't cost a visitor their demo. */
const TRIES = 3;

/**
 * Makes the visitors' copies of the demo and deletes them again. It holds the
 * owner's database login, which the API never does, so it runs as a process
 * of its own and takes no requests: the links in the database are its orders.
 */
export class DemoKeeper {
  private readonly logger = new Logger(DemoKeeper.name);
  private syncedAt = 0;
  private readonly failures = new Map<string, number>();

  /** `app` fills the copies through the same rules a person's work passes. */
  constructor(
    private readonly db: Db,
    private readonly app: NestFastifyApplication,
    private readonly config: AppConfig,
  ) {}

  /** One round. Copies that are done with go first, then the oldest waiting link gets its own. */
  async work(): Promise<void> {
    await onlyOneKeeper(this.db, async () => {
      const main = await agencyBySubdomain(this.db, this.config.DEMO_SUBDOMAIN);
      if (!main) return;
      await this.sync(main.id);
      for (const link of await linksToClear(this.db, main.id, this.config.DEMO_COPY_KEPT_DAYS))
        await this.clear(link);
      const next = await nextLinkToMake(this.db, main.id);
      if (next) await this.make(next);
    });
  }

  private async sync(mainId: string): Promise<void> {
    if (Date.now() - this.syncedAt < SYNC_EVERY_MS) return;
    await syncDemoCopies(this.db, mainId);
    this.syncedAt = Date.now();
  }

  /** One copy that can't be cleared is tried again next round and holds up no other. */
  private async clear(link: DemoLinkWork): Promise<void> {
    try {
      if (link.copyAgencyId) await this.removeCopy(link.copyAgencyId);
      await forgetDeletedLink(this.db, link);
      this.logger.log({ event: "demo_copy_removed", linkId: link.id }, "Removed a demo copy");
    } catch (error) {
      this.logger.error({ err: error, linkId: link.id }, "Could not remove a demo copy");
    }
  }

  /** It stays the oldest waiting link until it is made or given up on, so a retry is the next round. */
  private async make(link: DemoLinkWork): Promise<void> {
    try {
      // Left half-made by a restart or an earlier try.
      if (link.copyAgencyId) await this.removeCopy(link.copyAgencyId);
      await this.fill(link);
      await markLinkReady(this.db, link);
      this.failures.delete(link.id);
      this.logger.log({ event: "demo_copy_made", linkId: link.id }, "Made a demo copy");
    } catch (error) {
      await this.countFailure(link, error);
    }
  }

  private async countFailure(link: DemoLinkWork, error: unknown): Promise<void> {
    const failures = (this.failures.get(link.id) ?? 0) + 1;
    this.logger.error({ err: error, linkId: link.id, failures }, "Could not make a demo copy");
    this.failures.set(link.id, failures);
    if (failures < TRIES) return;
    await markLinkFailed(this.db, link);
    this.failures.delete(link.id);
  }

  private async fill(link: DemoLinkWork): Promise<void> {
    const sample = sampleSets[link.businessType];
    // Used by the filling alone and kept nowhere: a copy is only entered through its link.
    const password = newToken();
    await makeDemoCopy(this.db, link, sample, password);
    const host = `${link.copySubdomain}.${this.config.BASE_DOMAIN}`;
    await seedShowcase(this.app, { host, password, sample });
  }

  /** Files first: while the rows are there, an interrupted removal starts over. */
  private async removeCopy(agencyId: string): Promise<void> {
    await assertDemoCopy(this.db, agencyId);
    await this.app.get(StorageService).removeAgency(agencyId);
    await removeDemoCopy(this.db, agencyId);
  }
}
