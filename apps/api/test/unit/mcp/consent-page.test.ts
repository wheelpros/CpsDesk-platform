import { fastify } from "fastify";
import { expect, it } from "vitest";
import type { AccessScope, Locale } from "@cpsdesk/contracts";
import { consentPage } from "../../../src/modules/connected-apps/consent/consent-page";
import { hostedProfiles } from "../../../src/modules/oauth/profiles/hosted";

async function render(
  locale: Locale,
  allowed: boolean,
  { withLogo = false, offered = [] as AccessScope[] } = {},
) {
  const server = fastify();
  const { name: app, origin: callbackOrigin } = hostedProfiles[locale === "ar" ? 1 : 0];
  server.get("/", (_, reply) =>
    consentPage(
      reply,
      locale,
      {
        name: "شركة & Co",
        color: null,
        logoUrl: withLogo ? "/api/agency/logo?variant=light" : null,
        logoDarkUrl: withLogo ? "/api/agency/logo?variant=dark" : null,
      },
      { app, callbackOrigin, allowed, offered, ticket: "fixture", name: "<Sam>" },
    ),
  );
  try {
    return await server.inject({ method: "GET", url: "/" });
  } finally {
    await server.close();
  }
}

it.each([
  ["en", "App domain"],
  ["ar", "نطاق التطبيق"],
  ["de", "App-Domain"],
  ["fr", "Domaine de l’application"],
  ["es", "Dominio de la aplicación"],
  ["it", "Dominio dell’app"],
] as const)(
  "shows the isolated callback host with its local label in %s",
  async (locale, label) => {
    const { body, headers } = await render(locale, true);
    const host = locale === "ar" ? "claude.ai" : "chatgpt.com";
    expect(body).toContain(`${label} <bdi dir="ltr">${host}</bdi>`);
    expect(body).toContain("<bdi>&lt;Sam&gt;</bdi>");
    expect(body).toContain("<bdi>شركة &amp; Co</bdi>");
    expect(body).not.toContain("https://");
    expect(headers["content-security-policy"]).toContain(`form-action 'self' https://${host}`);
    expect(headers["cache-control"]).toBe("no-store");
    expect(body).toContain('value="allow"');
  },
);

it("keeps the host visible when policy only permits denial", async () => {
  const { body } = await render("ar", false);
  expect(body).toContain('<bdi dir="ltr">claude.ai</bdi>');
  expect(body).toContain('value="deny"');
  expect(body).not.toContain('value="allow"');
});

it("keeps branded agency identity distinct from the callback host", async () => {
  const { body } = await render("en", true, { withLogo: true });
  expect(body).toContain('srcset="/api/agency/logo?variant=dark"');
  expect(body).toContain('alt="شركة &amp; Co"');
  expect(body).toContain("<bdi>&lt;Sam&gt;</bdi> · <bdi>شركة &amp; Co</bdi>");
  expect(body).toContain('App domain <bdi dir="ltr">chatgpt.com</bdi>');
});

it("offers each area as a ticked choice, and none when the app is blocked", async () => {
  const offered: AccessScope[] = ["clients:read", "projects:read"];
  const { body } = await render("ar", true, { offered });
  for (const scope of offered) expect(body).toContain(`name="access" value="${scope}" checked`);
  expect(body).not.toContain("meetings:read");
  expect((await render("en", false, { offered })).body).not.toContain("<fieldset");
  expect((await render("en", true)).body).not.toContain("<fieldset");
});
