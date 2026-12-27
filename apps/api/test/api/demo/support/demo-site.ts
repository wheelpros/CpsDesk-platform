import {
  accountTokens,
  agencyBySubdomain,
  createDb,
  demoLinks,
  eq,
  sql,
  withTenant,
  type Db,
} from "@cpsdesk/db";
import type { NestFastifyApplication } from "@nestjs/platform-fastify";
import { createApp } from "../../../../src/app";
import { hashToken, newToken } from "../../../../src/core/auth/tokens";
import { DemoKeeper } from "../../../../src/modules/demo/keeper/demo-keeper";
import { IdleJobs } from "../../../../src/modules/demo/keeper/idle-jobs";
import { keeperConfig } from "../../../../src/modules/demo/keeper/start-keeper";
import { freshAddress, hostOf, originOf, startTestApp, type TestApp } from "../../support/test-app";

const DAY = 86_400_000;
export const daysFromNow = (days: number) => new Date(Date.now() + days * DAY);

type LinkRow = typeof demoLinks.$inferSelect;
type Method = "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
type Answer = Awaited<ReturnType<typeof inject>>;
interface Sent {
  cookie?: string;
  payload?: object;
}

const inject = (
  app: NestFastifyApplication,
  subdomain: string,
  method: Method,
  url: string,
  { cookie = "", payload }: Sent = {},
) =>
  app.inject({
    method,
    url,
    payload,
    remoteAddress: freshAddress(),
    headers: { host: hostOf(subdomain), origin: originOf(subdomain), cookie },
  });

export const sessionIn = (answer: Answer) =>
  `cps_session=${answer.cookies.find((cookie) => cookie.name === "cps_session")?.value}`;

/** A demo site with its keeper, which works when told to rather than on its own. */
export interface DemoSite extends TestApp {
  keeper: DemoKeeper;
  /** cps_owner, as the keeper connects. */
  owner: Db;
  mainId: string;
  /** Adds a link as the Director's page would, and returns its code. */
  addLink: (subdomain: string, values?: Partial<LinkRow>) => Promise<string>;
  linkOf: (subdomain: string) => Promise<LinkRow | undefined>;
  allLinks: () => Promise<LinkRow[]>;
  changeLink: (subdomain: string, values: Partial<LinkRow>) => Promise<void>;
  idOf: (subdomain: string) => Promise<string>;
  /** Makes every pass into a copy a minute older than it is. */
  agePasses: (subdomain: string) => Promise<void>;
  /** A request as the portal at that address would send it. */
  ask: (subdomain: string, method: Method, url: string, sent?: Sent) => Promise<Answer>;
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
  const idOf = async (subdomain: string) => (await agencyBySubdomain(owner, subdomain))!.id;
  const mainId = await idOf(config.DEMO_SUBDOMAIN);
  const inMain = <T>(fn: Parameters<typeof withTenant<T>>[2]) => withTenant(owner, mainId, fn);

  return {
    ...testApp,
    owner,
    mainId,
    ask: (...request) => inject(testApp.app, ...request),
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
    allLinks: () => inMain((tx) => tx.select().from(demoLinks)),
    idOf,
    agePasses: async (subdomain) => {
      await withTenant(owner, await idOf(subdomain), (tx) =>
        tx
          .update(accountTokens)
          .set({ expiresAt: sql`${accountTokens.expiresAt} - interval '1 minute'` })
          .where(eq(accountTokens.purpose, "demo_entry")),
      );
    },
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
