import { afterAll, beforeAll, expect } from "vitest";
import type { StaffMember } from "@cpsdesk/contracts";
import { accountTokens, auditEvents, desc, eq, sql, withTenant } from "@cpsdesk/db";
import { projectFixtures, type ProjectFixtures } from "../support/project-fixtures";
import {
  freshAddress,
  hostOf,
  originOf,
  signIn,
  startTestApp,
  type TestApp,
} from "../support/test-app";

let counter = 0;

/** Settings > Staff as acme's Director, for tests that change people. Call it once per file. */
export function staffSuite() {
  let testApp: TestApp;
  let f: ProjectFixtures;
  let director: string;

  beforeAll(async () => {
    testApp = await startTestApp();
    f = await projectFixtures(testApp);
    director = await signIn(testApp.app, "acme");
  }, 120_000);

  afterAll(async () => {
    await f?.close();
    await testApp?.close();
  });

  const url = (id: string, path = "") => `/api/settings/staff/${id}${path}`;
  const asDirector = (method: "GET" | "POST" | "PUT" | "DELETE", path: string, body?: object) =>
    f.call(director, method, path, body);

  const find = async (id: string, query = ""): Promise<StaffMember | undefined> => {
    const { items } = (await asDirector("GET", `/api/settings/staff?${query}`)).json();
    return items.find((person: StaffMember) => person.id === id);
  };

  return {
    suite: () => ({ testApp, f, director }),
    asDirector,
    url,
    /** Someone invited just now, who hasn't joined. */
    invite: async (name = "Nadia Invited", email = `invited-${++counter}@acme.test`) => {
      const res = await asDirector("POST", "/api/settings/staff", {
        name,
        email,
        role: "admin",
        departmentId: null,
        reportsToId: null,
      });
      expect(res.statusCode, res.body).toBe(201);
      return { id: res.json().id as string, email };
    },
    person: async (name: string, id: string) =>
      (await find(id, `search=${encodeURIComponent(name)}`))!,
    listed: find,
    /** The secret in the newest email to this address. */
    linkTokenOf: async (email: string) => {
      await testApp.mailSettled();
      return /#token=([\w-]{43})/.exec(testApp.mail.lastTo(email)!.text)![1]!;
    },
    /** From a browser nobody is signed in to. */
    visitor: (path: string, payload: object) =>
      testApp.app.inject({
        method: "POST",
        url: path,
        payload,
        headers: { host: hostOf("acme"), origin: originOf("acme") },
        remoteAddress: freshAddress(),
      }),
    /** Makes the person's links look this many minutes older. */
    ageLinks: (userId: string, minutes: number) =>
      withTenant(f.owner.db, f.acmeId, (tx) =>
        tx
          .update(accountTokens)
          .set({
            createdAt: sql`${accountTokens.createdAt} - make_interval(mins => ${minutes})`,
            expiresAt: sql`${accountTokens.expiresAt} - make_interval(mins => ${minutes})`,
          })
          .where(eq(accountTokens.userId, userId)),
      ),
    /** What Tracking holds about someone, newest first. */
    trackedFor: (targetId: string) =>
      withTenant(f.owner.db, f.acmeId, (tx) =>
        tx
          .select()
          .from(auditEvents)
          .where(eq(auditEvents.targetId, targetId))
          .orderBy(desc(auditEvents.createdAt)),
      ),
  };
}
