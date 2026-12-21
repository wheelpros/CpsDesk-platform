import { randomUUID } from "node:crypto";
import { expect, it } from "vitest";
import { z } from "zod";
import {
  CLIENT_SCOPES,
  clientReadAreas,
  clientChangeAreas,
  connectionPolicy,
} from "@cpsdesk/contracts";
import { clientFixture, data, scope } from "../support/mcp/client-accounts";
import { authorize } from "../support/mcp/oauth/authorization";
import { issuer } from "../support/mcp/oauth/issuer";
import { hostOf } from "../support/test-app";
import { exchange, invoke } from "../support/mcp/requests";
import { setCompanyOwner } from "../support/mcp/confirmations.repository";
import { allowApps, everyApp } from "../support/mcp/policy";
import { prepare, confirm, apply } from "../support/mcp/changes";
import { formBody } from "../support/form-fixtures";
import { projectBody } from "../support/project-fixtures";
import { caller } from "../support/people";
import { signIn } from "../support/test-app";

const fixture = clientFixture();
it("offers only the client's choices and two prompts, with no staff or client areas preselected", async () => {
  const { connect, cookie, owner, call } = fixture();
  const { page, send } = await connect();
  expect(page).not.toContain('value="projects:read"');
  expect(page).not.toContain(" checked");
  for (const scope of CLIENT_SCOPES) expect(page).toContain('value="' + scope + '"');
  const listing = await (await send({ method: "tools/list" })).text();
  expect(Buffer.byteLength(listing)).toBeLessThanOrEqual(65536);
  const tools = z
    .object({
      result: z.object({
        tools: z.array(
          z.object({ name: z.string(), annotations: z.object({ destructiveHint: z.boolean() }) }),
        ),
      }),
    })
    .parse(JSON.parse(listing)).result.tools;
  const names = tools.map((t) => t.name);
  expect(
    tools
      .filter((t) => t.annotations.destructiveHint)
      .map((t) => t.name)
      .sort(),
  ).toEqual([
    "confirm_change",
    "remove_teammate",
    "resend_team_invite",
    "respond_to_my_meeting",
    "revoke_team_invite",
    "submit_my_form",
  ]);
  expect(names.sort()).toEqual(
    [
      "whoami",
      "confirm_change",
      ...Object.keys(clientReadAreas),
      ...Object.keys(clientChangeAreas),
    ].sort(),
  );
  const prompts = await (await send({ method: "prompts/list" })).text();
  expect(prompts).toContain("my_project_update");
  expect(prompts).toContain("my_form_checklist");
  expect(prompts).not.toContain("weekly_client_report");
  expect(
    await (await send({ name: "get_project", args: { id: randomUUID() } })).json(),
  ).not.toHaveProperty("result.structuredContent");
  await expect(connect(owner, ["projects:read"])).rejects.toThrow("(403)");
  await expect(connect(cookie, ["my_projects:read"])).rejects.toThrow("(403)");
  const staff = await connect(cookie, ["projects:read"]);
  expect(staff.page).not.toContain("my_projects:read");
  const mine = await call(owner, "GET", "/api/me/connected-apps");
  expect(mine.statusCode).toBe(200);
  expect(mine.body).toContain("my_projects:read");
  expect((await call(owner, "GET", "/api/me/connected-apps/activity")).statusCode).toBe(200);
});
it("hides owner tools from teammates and checks current company and agency on every record", async () => {
  const { connect, login, clientId, call, cookie, portal } = fixture();
  const teammate = await login("teammate");
  const { page, send } = await connect(teammate, [
    "my_forms:read",
    "my_projects:read",
    "my_forms:write",
  ]);
  for (const area of [
    "my_team:read",
    "my_team:write",
    "my_notifications:read",
    "my_responses:write",
    "my_bookings:read",
  ])
    expect(page).not.toContain(area);
  const project = z
    .object({ id: z.uuid() })
    .parse((await call(cookie, "POST", "/api/projects", projectBody(clientId))).json());
  expect(await data(send, "get_my_project", project)).toMatchObject(project);
  const form = z
    .object({ id: z.uuid() })
    .parse((await call(cookie, "POST", "/api/forms", formBody(clientId))).json());
  const other = (await connect(await login("blue-dune"))).send;
  const beta = caller(portal.app, "beta");
  const director = await signIn(portal.app, "beta");
  const account = z
    .object({ items: z.array(z.object({ id: z.uuid() })) })
    .parse((await beta(director, "GET", "/api/clients")).json()).items[0]!.id;
  const foreign = z
    .object({ id: z.uuid() })
    .parse((await beta(director, "POST", "/api/projects", projectBody(account))).json());
  const refusal = async (id: string) =>
    (await other({ name: "get_my_project", args: { id } })).json();
  const missing = await refusal(randomUUID());
  expect(missing).not.toHaveProperty("result.structuredContent");
  for (const id of [project.id, foreign.id, "bad"]) expect(await refusal(id)).toEqual(missing);
  expect(
    await (
      await other({ name: "submit_my_form", args: { ...form, version: 1, answers: [] } })
    ).json(),
  ).toHaveProperty("result.isError", true);
  const detail = await data(send, "get_my_form", form);
  const question = z
    .object({ sections: z.array(z.object({ questions: z.array(z.object({ id: z.uuid() })) })) })
    .parse(detail).sections[0]!.questions[0]!;
  const answer = {
    ...form,
    version: detail.version,
    answers: [{ questionId: question.id, value: { text: "Furniture" } }],
  };
  const proof = await prepare(send, "submit_my_form", answer);
  expect(proof.summary).toContain("What do you sell?");
  const owner = await connect();
  expect(await confirm(owner.send, proof)).not.toHaveProperty("result.structuredContent");
  await apply(owner.send, "submit_my_form", answer);
  expect(await confirm(send, proof)).toHaveProperty("result.isError", true);
  expect(await data(send, "get_my_form", form)).toMatchObject({ status: "answered" });
});
it("withdraws owner tools on the next call and never broadens a teammate's existing approval", async () => {
  const { connect, clientId, login, portal } = fixture();
  const { send } = await connect();
  const teammate = await connect(await login("teammate"), ["my_projects:read"]);
  const people = z
    .array(z.object({ isOwner: z.boolean(), id: z.uuid() }))
    .parse((await data(send, "my_team")).people);
  const owner = people.find((p) => p.isOwner)!;
  const other = people.find((p) => !p.isOwner)!;
  const email = "pending-owner-change@example.test";
  const proof = await prepare(send, "invite_teammate", { email });
  await setCompanyOwner(portal, clientId, other.id);
  try {
    for (const connection of [send, teammate.send]) {
      expect(await (await connection({ name: "my_team" })).json()).not.toHaveProperty(
        "result.structuredContent",
      );
      await data(connection, "my_projects");
    }
    expect(await confirm(send, proof)).not.toHaveProperty("result.structuredContent");
    expect(portal.mail.lastTo(email)).toBeFalsy();
  } finally {
    await setCompanyOwner(portal, clientId, owner.id);
  }
});
it("checks a narrowed app policy again at confirmation and on refresh", async () => {
  const { connect, portal, second, first } = fixture();
  const { send, pair } = await connect();
  const proof = await prepare(send, "invite_teammate", {
    email: "pending-area-change@example.test",
  });
  await allowApps(portal, everyApp, "demo", ["my_projects:read"], true);
  try {
    expect(await confirm(send, proof)).not.toHaveProperty("result.structuredContent");
    const response = await exchange(second.fetch, {
      grant_type: "refresh_token",
      refresh_token: pair.refresh_token,
    });
    expect(response.status).toBe(200);
    const refreshed = z.object({ access_token: z.string() }).parse(await response.json());
    expect(await (await invoke(first.fetch, refreshed.access_token)).json()).toMatchObject({
      result: { structuredContent: { capabilities: ["whoami", "my_projects:read"] } },
    });
  } finally {
    await allowApps(
      portal,
      everyApp,
      "demo",
      ["projects:read", "messages:read", ...CLIENT_SCOPES],
      true,
    );
  }
});
it("keeps the switches independent and permanently revokes client connections on shutdown", async () => {
  const { connect, call, cookie, owner, first, second, portal } = fixture();
  const path = "/api/settings/connected-apps";
  async function save(staffEnabled: boolean, clientsEnabled: boolean) {
    const { revision } = connectionPolicy.parse((await call(cookie, "GET", path)).json());
    const result = await portal.app.inject({
      url: path,
      method: "PUT",
      headers: { cookie, host: hostOf("demo"), origin: issuer },
      payload: {
        revision,
        staffEnabled,
        clientsEnabled,
        applications: everyApp.map((id) => ({ id, access: ["projects:read", ...CLIENT_SCOPES] })),
      },
    });
    expect(result.statusCode, result.body).toBe(200);
  }
  const staff = await connect(cookie, ["projects:read"]);
  const client = await connect();
  await save(false, true);
  expect((await staff.send({})).status).toBe(401);
  expect((await client.send({})).status).toBe(200);
  await save(true, true);
  const current = await connect(cookie, ["projects:read"]);
  await save(true, false);
  expect((await current.send({})).status).toBe(200);
  await expect(authorize(first.fetch, owner, "allow", { scope, access: [] })).rejects.toThrow(
    "(403)",
  );
  await save(true, true);
  expect((await client.send({}, true)).status).toBe(401);
  expect(
    (
      await exchange(second.fetch, {
        grant_type: "refresh_token",
        refresh_token: client.pair.refresh_token,
      })
    ).status,
  ).toBe(400);
});
