import { beforeAll, expect } from "vitest";
import { z } from "zod";
import { CLIENT_ACCESS, CLIENT_SCOPES, type AccessScope } from "@cpsdesk/contracts";
import { DEMO_PASSWORD } from "@cpsdesk/db";
import { signIn } from "../test-app";
import { caller } from "../people";
import { authorize } from "./oauth/authorization";
import { exchange, invoke } from "./requests";
import { mcpFixture, unlimitedCalls, type Pair } from "./fixture";
import { allowApps, everyApp } from "./policy";
import type { Send } from "./changes";

const STAFF_AREAS: AccessScope[] = ["projects:read", "messages:read"];
const scopeOf = (areas: readonly AccessScope[]) => ["whoami", ...STAFF_AREAS, ...areas].join(" ");
export const scope = scopeOf(CLIENT_SCOPES);

export function clientFixture({ pageTools = false } = {}) {
  const areas: AccessScope[] = pageTools ? [...CLIENT_ACCESS] : [...CLIENT_SCOPES];
  if (pageTools) unlimitedCalls();
  const fixture = mcpFixture(
    false,
    true,
    true,
    true,
    false,
    true,
    false,
    false,
    true,
    false,
    pageTools,
  );
  let owner: string, clientId: string;
  const login = (email: string) =>
    signIn(fixture().portal.app, "demo", DEMO_PASSWORD, email + "@acme.test");
  beforeAll(async () => {
    const { portal, cookie } = fixture();
    owner = await login("client");
    const list = await caller(portal.app, "demo")(cookie, "GET", "/api/clients");
    clientId = z
      .object({ items: z.array(z.object({ id: z.uuid(), name: z.string() })) })
      .parse(list.json())
      .items.find((c) => c.name === "Northwind Trading")!.id;
    await allowApps(portal, everyApp, "demo", [...STAFF_AREAS, ...areas], true);
  });
  async function connect(session = owner, access: AccessScope[] = areas) {
    const { first, second } = fixture();
    let page = "";
    const { error, ...proof } = await authorize(first.fetch, session, "allow", {
      scope: scopeOf(areas),
      access,
      onPage: (html) => {
        page = html;
      },
    });
    expect(error).toBeNull();
    const reply = await exchange(second.fetch, { ...proof, grant_type: "authorization_code" });
    expect(reply.status).toBe(200);
    const pair = (await reply.json()) as Pair;
    const send: Send = (options, replica = false) =>
      invoke(replica ? second.fetch : first.fetch, pair.access_token, options);
    return { send, page, pair };
  }
  return () => ({
    ...fixture(),
    owner,
    connect,
    login,
    clientId,
    call: caller(fixture().portal.app, "demo"),
  });
}
export async function data(send: Send, name: string, args: object = {}) {
  const response = await send({ name, args });
  const body = await response.json();
  expect(body, name).toHaveProperty("result.structuredContent.untrusted_content");
  expect(JSON.stringify(body)).not.toMatch(
    /photoUrl|downloadUrl|storageKey|tokenHash|#token=|passwordHash|private sentinel|imageUrl|coverUrl/i,
  );
  return z
    .object({
      result: z.object({
        structuredContent: z.object({ untrusted_content: z.record(z.string(), z.unknown()) }),
      }),
    })
    .parse(body).result.structuredContent.untrusted_content;
}
