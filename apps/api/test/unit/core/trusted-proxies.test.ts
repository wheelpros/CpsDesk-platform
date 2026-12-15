import Fastify from "fastify";
import { describe, expect, it } from "vitest";
import { trustedProxiesSchema } from "../../../src/core/http/trusted-proxies";

describe("which proxies are trusted", () => {
  it.each([
    [undefined, false],
    ["", false],
    ["false", false],
    ["true", true],
    [
      "uniquelocal, 173.245.48.0/20,2400:cb00::/32",
      ["uniquelocal", "173.245.48.0/20", "2400:cb00::/32"],
    ],
  ])("reads %s", (value, expected) => expect(trustedProxiesSchema.parse(value)).toEqual(expected));

  it.each([
    "yes",
    "0.0.0.0/0",
    "::/0",
    "10.0.0.0/33",
    "10.0.0.0/8/8",
    "uniquelocal,",
    "example.com",
  ])("refuses %s", (value) => expect(trustedProxiesSchema.safeParse(value).success).toBe(false));

  it("takes the address the proxy saw, not one the visitor wrote", async () => {
    const app = Fastify({ trustProxy: trustedProxiesSchema.parse("uniquelocal") });
    app.get("/", (request) => ({ ip: request.ip, host: request.host }));
    const ask = async (remoteAddress: string) =>
      (
        await app.inject({
          url: "/",
          remoteAddress,
          headers: {
            host: "acme.cpsdesk.test",
            "x-forwarded-for": "1.2.3.4, 203.0.113.9",
            "x-forwarded-host": "beta.cpsdesk.test",
          },
        })
      ).json();

    expect(await ask("10.0.1.5")).toEqual({ ip: "203.0.113.9", host: "beta.cpsdesk.test" });
    expect(await ask("198.51.100.7")).toEqual({ ip: "198.51.100.7", host: "acme.cpsdesk.test" });
    await app.close();
  });
});
