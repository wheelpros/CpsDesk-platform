import {
  connectionPolicy,
  registrationStatus,
  savedConnectionPolicy,
  staffConnectionPage,
} from "@cpsdesk/contracts";
import { afterAll, expect, it, vi } from "vitest";
import { DocumentTransport } from "../../../src/modules/oauth/cimd/transport";
import { mcpFixture, type Pair } from "../support/mcp/fixture";
import { authorize } from "../support/mcp/oauth/authorization";
import { issuer } from "../support/mcp/oauth/issuer";
import { exchange, invoke } from "../support/mcp/requests";
import { replica } from "../support/mcp/replica";
import { allowApps } from "../support/mcp/policy";

const fixture = mcpFixture(true, true);
const root = "https://mcp.cpsdesk.com/oauth/";
const transport = vi
  .spyOn(DocumentTransport.prototype, "retrieve")
  .mockImplementation(async (id) => {
    const app = id === root + "claude.json" ? "claude" : "chatgpt";
    return {
      body: {
        client_id: id,
        client_name: app,
        redirect_uris: [root + "callback/" + app],
        response_types: ["code"],
        grant_types: ["authorization_code", "refresh_token"],
        token_endpoint_auth_method: "none",
      },
      ttl: 300,
    };
  });
afterAll(() => {
  transport.mockRestore();
});

it.each(["claude", "chatgpt"])(
  "requires the company switch and an approved gateway identity for %s",
  async (app) => {
    const { portal, first, cookie } = fixture();
    const clientId = root + app + ".json";
    const options = { clientId, redirectUri: root + "callback/" + app };
    transport.mockClear();
    await expect(authorize(first.fetch, cookie, "allow", options)).rejects.toThrow();
    expect(transport).not.toHaveBeenCalled();
    portal.config.MCP_GATEWAY = true;
    const enabled = await replica(portal);
    try {
      await allowApps(portal, ["gateway-" + app]);
      const { error, ...proof } = await authorize(enabled.fetch, cookie, "allow", options);
      expect(error).toBeNull();
      const response = await exchange(enabled.fetch, {
        ...proof,
        grant_type: "authorization_code",
      });
      expect(response.status).toBe(200);
      const pair = (await response.json()) as Pair;
      expect((await invoke(enabled.fetch, pair.access_token)).status).toBe(200);
      expect((await invoke(first.fetch, pair.access_token)).status).toBe(401);
      expect(
        (
          await exchange(first.fetch, {
            grant_type: "refresh_token",
            client_id: clientId,
            refresh_token: pair.refresh_token,
          })
        ).status,
      ).not.toBe(200);
      await allowApps(portal, [app === "claude" ? "gateway-chatgpt" : "gateway-claude"]);
      expect((await invoke(enabled.fetch, pair.access_token)).status).toBe(401);
    } finally {
      await enabled.close();
      portal.config.MCP_GATEWAY = false;
    }
  },
);

const settings = "/api/settings/connected-apps";

it.each(["ChatGPT", "Claude"] as const)(
  "gives %s one switch that approves only its gateway application",
  async (name) => {
    const { portal, cookie, first } = fixture();
    const key = name.toLowerCase();
    const id = "cpsdesk-" + key;
    const other = name === "Claude" ? "ChatGPT" : "Claude";
    const gatewayId = "gateway-" + key;
    const chosen = { id, access: ["clients:read"] };
    const retained = { id: "cpsdesk-" + other.toLowerCase(), access: [] };
    await allowApps(portal, [id], "demo", ["clients:read"]);
    const enabled = await replica({ ...portal, config: { ...portal.config, MCP_GATEWAY: true } });
    const send = enabled.fetch;
    const read = async (from = send) =>
      connectionPolicy.parse(await (await from(settings, { headers: { cookie } })).json());
    const write = (payload: object, bulk = false) =>
      send(settings + (bulk ? "/disconnect" : ""), {
        method: bulk ? "POST" : "PUT",
        headers: { cookie, origin: issuer, "content-type": "application/json" },
        body: JSON.stringify(payload),
      });
    const save = (revision: number, applications: object[]) =>
      write({ revision, staffEnabled: true, applications });
    const platform = (policy: Awaited<ReturnType<typeof read>>) =>
      policy.applications.find((app) => app.id === id);
    try {
      // An approval given for the direct route never turns the platform on.
      const initial = await read();
      expect(initial.applications.map((app) => app.name)).toEqual(["ChatGPT", "Claude"]);
      expect(initial.applications.every((app) => !app.allowed && !app.access.length)).toBe(true);
      expect(platform(await read(first.fetch))).toMatchObject({ allowed: true });
      const refused = [
        { ...chosen, id: gatewayId },
        { ...chosen, methods: "both" },
      ];
      for (const app of refused) expect((await save(initial.revision, [app])).status).toBe(400);

      const saved = savedConnectionPolicy.parse(
        await (await save(initial.revision, [chosen, retained])).json(),
      ).policy;
      expect(platform(saved)).toMatchObject({ allowed: true, access: ["clients:read"] });
      expect((await save(initial.revision, [retained])).status).toBe(409);
      // The direct approval is gone, so switching the gateway off opens nothing by itself.
      const off = await read(first.fetch);
      expect(off.applications.every((app) => !app.allowed)).toBe(true);

      async function connect(client: "Claude" | "ChatGPT") {
        const app = client.toLowerCase();
        const pages: string[] = [];
        const { error, ...proof } = await authorize(send, cookie, "allow", {
          clientId: root + app + ".json",
          redirectUri: root + "callback/" + app,
          onPage: (html) => pages.push(html),
          ...(client === name && { scope: "whoami clients:read", access: ["clients:read"] }),
        });
        expect(error).toBeNull();
        expect(pages[0]).toContain(client);
        expect(pages[0]).not.toContain("via CpsDesk");
        const response = await exchange(send, { ...proof, grant_type: "authorization_code" });
        expect(response.status).toBe(200);
        return { ...((await response.json()) as Pair), client_id: proof.client_id };
      }
      const own = await connect(name);
      const separate = await connect(other);
      const before = await read();
      expect(platform(before)?.connections).toBe(1);
      const filtered = async () =>
        staffConnectionPage.parse(
          await (
            await send(settings + "/connections?applicationId=" + id, { headers: { cookie } })
          ).json(),
        );
      expect(await filtered()).toMatchObject({
        total: 1,
        items: [
          {
            applicationId: gatewayId,
            applicationName: name,
            capabilities: ["whoami", "clients:read"],
          },
        ],
      });
      const narrowed = await save(before.revision, [{ id, access: [] }, retained]);
      const { policy, disconnected } = savedConnectionPolicy.parse(await narrowed.json());
      expect(disconnected).toBe(0);
      expect((await filtered()).items[0]?.capabilities).toEqual(["whoami"]);
      expect((await invoke(send, own.access_token)).status).toBe(200);

      const { revision } = policy;
      const ended =
        name === "Claude"
          ? await write({ revision, target: "application", applicationId: id }, true)
          : await save(revision, [retained]);
      expect(await ended.json()).toMatchObject({ disconnected: 1 });
      expect((await filtered()).total).toBe(0);
      expect((await save((await read()).revision, [chosen, retained])).status).toBe(200);
      expect((await invoke(send, own.access_token)).status).toBe(401);
      const { client_id, refresh_token } = own;
      expect(
        (await exchange(send, { grant_type: "refresh_token", client_id, refresh_token })).status,
      ).toBe(400);
      expect((await invoke(send, separate.access_token)).status).toBe(200);
    } finally {
      await enabled.close();
    }
  },
);

it("checks the registration of the gateway application under the platform's id", async () => {
  const { portal, cookie, first } = fixture();
  const enabled = await replica({ ...portal, config: { ...portal.config, MCP_GATEWAY: true } });
  const status = async (from: typeof first) =>
    registrationStatus.parse(
      await (await from.fetch(settings + "/registration-status", { headers: { cookie } })).json(),
    ).applications;
  try {
    // The cases above registered both gateway documents and neither direct one.
    const both = (state: string) =>
      ["cpsdesk-chatgpt", "cpsdesk-claude"].map((applicationId) => ({
        applicationId,
        status: state,
      }));
    expect(await status(enabled)).toEqual(both("active"));
    expect(await status(first)).toEqual(both("unregistered"));
  } finally {
    await enabled.close();
  }
});
