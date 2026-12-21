import { Readable } from "node:stream";
import { expect, it } from "vitest";
import { clients, documentFor, verifyClient } from "../../src/oauth/profiles.js";
import { Portal } from "../../src/portal/portal.js";
import { publicAddress } from "../../src/portal/public-address.js";
import { readJson, send } from "../../src/portal/transport.js";

const json = (value: unknown) => ({
  status: 200,
  type: "application/json",
  body: Readable.from([JSON.stringify(value)]),
});
const signal = AbortSignal.timeout(5000);
it.each(["claude", "chatgpt"] as const)(
  "pins the %s client and the corresponding portal redirect",
  async (app) => {
    const client = clients[app];
    const doc = { ...documentFor(app), client_id: client.id, redirect_uris: [client.redirect] };
    expect(await verifyClient(async () => json(doc), app, signal)).toBe(true);
    expect(
      await verifyClient(
        async () => json({ ...doc, redirect_uris: ["https://wrong.example"] }),
        app,
        signal,
      ),
    ).toBe(false);
    const issuer = "https://portal.example";
    const discovery = {
      issuer,
      authorization_endpoint: issuer + "/api/oauth/authorize",
      token_endpoint: issuer + "/api/oauth/token",
      scopes_supported: ["whoami"],
      client_id_metadata_document_supported: true,
    };
    const portal = new Portal(async () => json(discovery));
    const result = await portal.authorize("portal.example", app, ["whoami", "work:read"], signal);
    const query = new URL(result.url("state", "verifier")).searchParams;
    expect(query.get("scope")).toBe("whoami");
    expect(query.get("redirect_uri")).toBe("https://mcp.cpsdesk.com/oauth/callback/" + app);
    expect(query.get("code_challenge_method")).toBe("S256");
    await expect(portal.authorize("foreign.example", app, ["whoami"], signal)).rejects.toThrow();
  },
);
it("refuses private destinations and oversized metadata", async () => {
  for (const address of ["127.0.0.1", "10.2.3.4", "169.254.169.254", "::1", "::ffff:127.0.0.1"])
    expect(publicAddress(address)).toBe(false);
  await expect(send(new URL("https://127.0.0.1/"), signal)).rejects.toThrow();
  await expect(readJson(json("x".repeat(33000)))).rejects.toThrow();
});
