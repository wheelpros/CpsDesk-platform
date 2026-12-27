import { agencyBySubdomain, createDb, demoLinks, eq, withTenant, type Db } from "@cpsdesk/db";
import type { NestFastifyApplication } from "@nestjs/platform-fastify";
import { createApp } from "../../../../src/app";
import { hashToken, newToken } from "../../../../src/core/auth/tokens";
import { DemoKeeper } from "../../../../src/modules/demo/keeper/demo-keeper";
import { IdleJobs } from "../../../../src/modules/demo/keeper/idle-jobs";
import { keeperConfig } from "../../../../src/modules/demo/keeper/start-keeper";
import { startTestApp, type TestApp } from "../../support/test-app";

const DAY = 86_400_000;
export const daysFromNow = (days: number) => new Date(Date.now() + days * DAY);

type LinkRow = typeof demoLinks.$inferSelect;

/** A demo site with its keeper, which works when told to rather than on its own. */
export interface DemoSite extends TestApp {
  keeper: DemoKeeper;
  /** cps_owner, as the keeper connects. */
  owner: Db;
  mainId: string;
  /** Adds a link as the Director's page would, and returns its code. */
  addLink: (subdomain: string, values?: Partial<LinkRow>) => Promise<string>;
  linkOf: (subdomain: string) => Promise<LinkRow | undefined>;
  changeLink: (subdomain: string, values: Partial<LinkRow>) => Promise<void>;
}

export async function startDemoSite(): Promise<DemoSite> {
  const testApp = await startTestApp({ demoLinks: true });
  const config = keeperConfig(testApp.config);
  const keeperApp: NestFastifyApplication = await createApp(config, {
    mailer: testApp.mail,
    objectStore: testApp.store,
    delayedJobs: new IdleJobs(),
  });
  const { db: owner, pool } = createDb(testApp.database.ownerUrl, 3);
  const main = await agencyBySubdomain(owner, config.DEMO_SUBDOMAIN);
  const mainId = main!.id;
  const inMain = <T>(fn: Parameters<typeof withTenant<T>>[2]) => withTenant(owner, mainId, fn);

  return {
    ...testApp,
    owner,
    mainId,
    keeper: new DemoKeeper(owner, keeperApp, config),
    addLink: async (copySubdomain, values) => {
      const code = newToken();
      await inMain((tx) =>
        tx.insert(demoLinks).values({
          agencyId: mainId,
          codeHash: hashToken(code),
          visitorName: "Lina Haddad",
          company: "Haddad Studio",
          email: "lina@haddad.example",
          businessType: "marketing_agency",
          days: 7,
          copySubdomain,
          endsAt: daysFromNow(14),
          ...values,
        }),
      );
      return code;
    },
    linkOf: (copySubdomain) =>
      inMain(async (tx) => {
        const rows = await tx
          .select()
          .from(demoLinks)
          .where(eq(demoLinks.copySubdomain, copySubdomain));
        return rows[0];
      }),
    changeLink: async (copySubdomain, values) => {
      await inMain((tx) =>
        tx.update(demoLinks).set(values).where(eq(demoLinks.copySubdomain, copySubdomain)),
      );
    },
    close: async () => {
      await keeperApp.close();
      await pool.end();
      await testApp.close();
    },
  };
}
