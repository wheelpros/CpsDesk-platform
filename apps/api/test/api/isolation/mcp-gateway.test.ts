import { connectionPolicy, savedConnectionPolicy, staffConnectionPage } from "@cpsdesk/contracts";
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
  "manages both %s routes together without widening an earlier approval",
  async (name) => {
    const { portal, cookie, first } = fixture();
    const key = name.toLowerCase();
    const id = "cpsdesk-" + key;
    const other = name === "Claude" ? "cpsdesk-chatgpt" : "cpsdesk-claude";
    const directoryId = "gateway-" + key;
    const shared = { id, access: ["clients:read"], methods: "both" };
    const retained = { id: other, access: [], methods: "both" };
    await allowApps(portal, [id], "demo", ["clients:read"]);
    const enabled = await replica({ ...portal, config: { ...portal.config, MCP_GATEWAY: true } });
    const send = enabled.fetch;
    const read = async () =>
      connectionPolicy.parse(await (await send(settings, { headers: { cookie } })).json());
    const write = (payload: object, bulk = false, request = send) =>
      request(settings + (bulk ? "/disconnect" : ""), {
        method: bulk ? "POST" : "PUT",
        headers: { cookie, origin: issuer, "content-type": "application/json" },
        body: JSON.stringify(payload),
      });
    const save = (revision: number, applications: object[]) =>
      write({ revision, staffEnabled: true, applications });
    try {
      // Each case shares the fixture but starts with no grants from previous logins.
      expect(
        (await write({ revision: (await read()).revision, target: "everyone" }, true)).status,
      ).toBe(200);
      const initial = await read();
      expect(initial.applications.map((app) => app.name)).toEqual(["ChatGPT", "Claude"]);
      expect(initial.applications.find((app) => app.id === id)).toMatchObject({
        allowed: true,
        directory: { id: directoryId, mode: "directOnly" },
      });
      expect((await save(initial.revision, [{ id, access: [] }])).status).toBe(409);
      expect((await save(initial.revision, [{ ...shared, id: directoryId }])).status).toBe(400);
      expect(
        (
          await write(
            { revision: initial.revision, staffEnabled: true, applications: [shared] },
            false,
            first.fetch,
          )
        ).status,
      ).toBe(409);
      const preserved = await save(initial.revision, [
        { id, methods: "preserve", access: [] },
        retained,
      ]);
      const unchanged = savedConnectionPolicy.parse(await preserved.json()).policy;
      expect(unchanged.applications.find((app) => app.id === id)).toMatchObject({
        access: ["clients:read"],
        directory: { mode: "directOnly" },
      });
      const edited = await save(unchanged.revision, [
        { id, methods: "single", access: [] },
        retained,
      ]);
      const single = savedConnectionPolicy.parse(await edited.json()).policy;
      expect(single.applications.find((app) => app.id === id)).toMatchObject({
        access: [],
        directory: { mode: "directOnly" },
      });
      const reply = await save(single.revision, [shared, retained]);
      const unified = savedConnectionPolicy.parse(await reply.json()).policy;
      expect(unified.applications.every((app) => app.directory?.mode === "shared")).toBe(true);
      expect((await save(single.revision, [retained])).status).toBe(409);

      async function connect(client: "Claude" | "ChatGPT", directory = false) {
        const { error, ...proof } = await authorize(send, cookie, "allow", {
          client,
          ...(directory && {
            clientId: root + key + ".json",
            redirectUri: root + "callback/" + key,
          }),
          ...(client === name && { scope: "whoami clients:read", access: ["clients:read"] }),
        });
        expect(error).toBeNull();
        const response = await exchange(send, { ...proof, grant_type: "authorization_code" });
        expect(response.status).toBe(200);
        return { ...((await response.json()) as Pair), client_id: proof.client_id };
      }
      const direct = await connect(name);
      const directory = await connect(name, true);
      const separate = await connect(name === "Claude" ? "ChatGPT" : "Claude");
      const before = await read();
      expect(before.applications.find((app) => app.id === id)?.connections).toBe(2);
      const filtered = async () =>
        staffConnectionPage.parse(
          await (
            await send(settings + "/connections?applicationId=" + id, { headers: { cookie } })
          ).json(),
        );
      const page = await filtered();
      expect(page.total).toBe(2);
      expect(page.items.map((app) => app.applicationId).sort()).toEqual([id, directoryId]);
      expect(page.items.every((app) => app.capabilities.includes("clients:read"))).toBe(true);
      const narrowed = await save(before.revision, [{ ...shared, access: [] }, retained]);
      const { policy, disconnected } = savedConnectionPolicy.parse(await narrowed.json());
      expect(disconnected).toBe(0);
      expect((await filtered()).items.map((app) => app.capabilities)).toEqual([
        ["whoami"],
        ["whoami"],
      ]);
      for (const pair of [direct, directory])
        expect((await invoke(send, pair.access_token)).status).toBe(200);

      const ended =
        name === "Claude"
          ? await write(
              { revision: policy.revision, target: "application", applicationId: id },
              true,
            )
          : await save(policy.revision, [retained]);
      expect(await ended.json()).toMatchObject({ disconnected: 2 });
      expect((await filtered()).total).toBe(0);
      expect((await save((await read()).revision, [shared, retained])).status).toBe(200);
      for (const { access_token, refresh_token, client_id } of [direct, directory]) {
        expect((await invoke(send, access_token)).status).toBe(401);
        expect(
          (await exchange(send, { grant_type: "refresh_token", client_id, refresh_token })).status,
        ).toBe(400);
      }
      expect((await invoke(send, separate.access_token)).status).toBe(200);
    } finally {
      await enabled.close();
    }
  },
);
