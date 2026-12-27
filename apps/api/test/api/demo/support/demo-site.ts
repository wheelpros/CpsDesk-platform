import {
  accountTokens,
  agencyBySubdomain,
  createDb,
  demoCopies,
  demoLinks,
  eq,
  sql,
  withTenant,
  type Db,
} from "@cpsdesk/db";
import type { NestFastifyApplication } from "@nestjs/platform-fastify";
import { hashToken, newToken } from "../../../../src/core/auth/tokens";
import { DemoKeeper } from "../../../../src/modules/demo/keeper/demo-keeper";
import { createKeeperApp, keeperConfig } from "../../../../src/modules/demo/keeper/keeper-app";
import { freshAddress, hostOf, originOf, startTestApp, type TestApp } from "../../support/test-app";

const DAY = 86_400_000;
export const daysFromNow = (days: number) => new Date(Date.now() + days * DAY);

type LinkRow = typeof demoLinks.$inferSelect;
type CopyRow = typeof demoCopies.$inferSelect;
type Method = "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
type Answer = Awaited<ReturnType<typeof inject>>;
interface Sent {
  cookie?: string;
  payload?: object | string;
  headers?: Record<string, string>;
}

const inject = (
  app: NestFastifyApplication,
  subdomain: string,
  method: Method,
  url: string,
  { cookie = "", payload, headers }: Sent = {},
) =>
  app.inject({
    method,
    url,
    payload,
    remoteAddress: freshAddress(),
    headers: { host: hostOf(subdomain), origin: originOf(subdomain), cookie, ...headers },
  });

export const sessionIn = (answer: Answer) =>
  `cps_session=${answer.cookies.find((cookie) => cookie.name === "cps_session")?.value}`;

/** A demo site with its keeper, which works when told to rather than on its own. */
export interface DemoSite extends TestApp {
  keeper: DemoKeeper;
  /** What the keeper fills copies through. */
  keeperApp: NestFastifyApplication;
  /** cps_owner, as the keeper connects. */
  owner: Db;
  mainId: string;
  /** Adds a link as the sales desk would, and returns its code. */
  addLink: (subdomain: string, values?: Partial<LinkRow>) => Promise<string>;
  linkOf: (subdomain: string) => Promise<LinkRow | undefined>;
  allLinks: () => Promise<LinkRow[]>;
  changeLink: (subdomain: string, values: Partial<LinkRow>) => Promise<void>;
  changeCopy: (subdomain: string, values: Partial<CopyRow>) => Promise<void>;
  idOf: (subdomain: string) => Promise<string>;
  /** Makes every pass into a copy a minute older than it is. */
  agePasses: (subdomain: string) => Promise<void>;
  /** Signs a visitor into the copy the way their link does. */
  visit: (code: string) => Promise<string>;
  /** What the sales desk's server sends about the links, with its key unless told otherwise. */
  desk: (method: Method, path?: string, payload?: object, key?: string) => Promise<Answer>;
  /** A request as the portal at that address would send it. */
  ask: (subdomain: string, method: Method, url: string, sent?: Sent) => Promise<Answer>;
}

const OPEN_URL = "/api/demo/entry/open";
const ENTER_URL = "/api/demo/entry/enter";

export async function startDemoSite(): Promise<DemoSite> {
  const deskKey = newToken();
  const testApp = await startTestApp({ demoLinks: { DEMO_DESK_KEY_HASH: hashToken(deskKey) } });
  const config = keeperConfig(testApp.config);
  const keeperApp = await createKeeperApp(config, {
    mailer: testApp.mail,
    objectStore: testApp.store,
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
    desk: (method, path = "", payload, key = deskKey) =>
      testApp.app.inject({
        method,
        url: `/api/demo/links${path}`,
        payload,
        remoteAddress: freshAddress(),
        headers: { host: hostOf(config.DEMO_SUBDOMAIN), authorization: `Bearer ${key}` },
      }),
    visit: async (code) => {
      const opened = await inject(testApp.app, config.DEMO_SUBDOMAIN, "POST", OPEN_URL, {
        payload: { code },
      });
      const { hostname, hash } = new URL(opened.json<{ url: string }>().url);
      const entered = await inject(testApp.app, hostname.split(".")[0]!, "POST", ENTER_URL, {
        payload: { pass: hash.slice(1) },
      });
      return sessionIn(entered);
    },
    keeper: new DemoKeeper(owner, keeperApp, config),
    keeperApp,
    addLink: async (copySubdomain, values) => {
      const code = newToken();
      await inMain((tx) =>
        tx.insert(demoLinks).values({
          agencyId: mainId,
          codeHash: hashToken(code),
          visitorName: "Lina Haddad",
          company: "Haddad Studio",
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
    changeCopy: async (subdomain, values) => {
      await withTenant(owner, await idOf(subdomain), (tx) => tx.update(demoCopies).set(values));
    },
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
