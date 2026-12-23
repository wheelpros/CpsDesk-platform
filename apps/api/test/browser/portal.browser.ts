import { resolve } from "node:path";
import { CLIENT_SCOPES, registrationStatus } from "@cpsdesk/contracts";
import { DEMO_PASSWORD } from "@cpsdesk/db";
import type { BrowserContext, Page } from "@playwright/test";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { DocumentTransport } from "../../src/modules/oauth/cimd/transport";
import { checkPage, consentFixture } from "./consent-fixture";
import { staffEmailOf } from "../api/support/test-app";
import { authorizationRequest } from "../api/support/mcp/oauth/authorization";
import { hostedDocuments } from "../api/support/mcp/oauth/hosted-documents";
import { issuer } from "../api/support/mcp/oauth/issuer";
import { exchange, invoke } from "../api/support/mcp/requests";
import type { Pair } from "../api/support/mcp/fixture";

// Serve only built static files. All API calls and callbacks use the existing loopback TLS gateway.
async function webAssets(context: BrowserContext) {
  await context.route(issuer + "/**", (route) => {
    const path = new URL(route.request().url()).pathname;
    if (path.startsWith("/api/") || path.startsWith("/.well-known/")) return route.continue();
    if (["/", "/sign-in", "/connected-apps", "/settings/connected-apps"].includes(path))
      return route.fulfill({ path: resolve("../web/dist/index.html") });
    if (/^\/(?:theme-init\.js|(?:assets|login-slides)\/[\w.-]+\.(?:js|css|woff2?|svg))$/.test(path))
      return route.fulfill({ path: resolve("../web/dist", path.slice(1)) });
    return route.abort();
  });
}

async function login(page: Page, locale: string, account = staffEmailOf("demo")) {
  const signIn = new URL(page.url());
  expect(signIn.origin + signIn.pathname).toBe(issuer + "/sign-in");
  const redirect = signIn.searchParams.get("redirect");
  expect(redirect).toMatch(/^\/api\/oauth\/connect\/[A-Za-z0-9_-]+$/);
  const email = page.locator('input[type="email"]');
  await email.waitFor();
  expect(await page.locator("body").innerText()).not.toMatch(
    /ChatGPT|Claude|chatgpt\.com|claude\.ai/,
  );
  expect(await page.locator('button[name="decision"]').count()).toBe(0);
  await checkPage(page, locale);
  await email.fill(account);
  const password = page.locator('input[type="password"]');
  await password.fill(DEMO_PASSWORD);
  await password.press("Enter");
  await page.waitForURL(issuer + redirect);
  expect(page.context().pages()).toHaveLength(1);
}

const languages = [
  ["en", "Disconnect", "1 connection"],
  ["ar", "قطع الاتصال", "اتصال واحد"],
  ["fr", "Déconnecter", "1 connexion"],
  ["de", "Trennen", "1 Verbindung"],
  ["es", "Desconectar", "1 conexión"],
  ["it", "Scollega", "1 collegamento"],
] as const;

async function checkRegistration(page: Page, client: string, applicationId: string, count: string) {
  const [reply] = await Promise.all([
    page.waitForResponse(issuer + "/api/settings/connected-apps/registration-status"),
    page.goto(issuer + "/settings/connected-apps"),
  ]);
  expect(reply.status()).toBe(200);
  expect(reply.headers()["cache-control"]).toContain("no-store");
  const registration = registrationStatus.parse(await reply.json());
  expect(registration.enabled).toBe(true);
  expect(registration.applications).toContainEqual({ applicationId, status: "active" });

  // The Director sees a connection count. Routine registration status stays out of the label.
  const toggle = page.getByRole("switch", { name: client, exact: true });
  expect(await toggle.isChecked()).toBe(true);
  const hint = await toggle.getAttribute("aria-describedby");
  expect(hint).toBeTruthy();
  const description = page.locator('[id="' + hint + '"]');
  expect(await description.innerText()).toBe(count);
}

describe.runIf(process.env.MCP_LOCAL_PORTAL === "1")("built staff portal", () => {
  const openBrowser = consentFixture({ cimd: true });
  beforeAll(() => {
    vi.spyOn(DocumentTransport.prototype, "retrieve").mockImplementation(async (id) => ({
      body: Object.values(hostedDocuments).find((doc) => doc.client_id === id),
      ttl: 300,
    }));
  });
  afterAll(() => {
    vi.restoreAllMocks();
  });

  it.each(languages)(
    "signs in, approves and disconnects in %s",
    async (locale, disconnect, count) => {
      const phone = ["ar", "de", "it"].includes(locale);
      const { context, server } = await openBrowser(locale, phone);
      context.setDefaultTimeout(15000);
      let cleanup: URLSearchParams | undefined;
      try {
        await webAssets(context);
        const page = await context.newPage();
        const client = phone ? "Claude" : "ChatGPT";
        const applicationId = client === "Claude" ? "cpsdesk-claude" : "cpsdesk-chatgpt";
        const { url, redirect_uri, state, verifier } = authorizationRequest(client);
        const client_id = hostedDocuments[client].client_id;
        url.searchParams.set("client_id", client_id);
        await page.goto(url.href);
        await login(page, locale);
        expect(await page.locator("h1 bdi").innerText()).toBe(client);
        expect(await page.locator(".app > span > bdi").first().innerText()).toBe(client);
        const domain = page.locator('.app bdi[dir="ltr"]');
        expect(await domain.innerText()).toBe(new URL(redirect_uri).hostname);
        expect(await domain.isVisible()).toBe(true);
        await checkPage(page, locale);
        await page.keyboard.press("Tab");
        expect(await page.locator(":focus").getAttribute("value")).toBe("deny");
        await page.keyboard.press("Tab");
        expect(await page.locator(":focus").getAttribute("value")).toBe("allow");
        await page.keyboard.press("Enter");
        await page.waitForURL((u) => u.origin + u.pathname === redirect_uri);
        const params = new URL(page.url()).searchParams;
        expect(params.get("state") === state && params.get("iss") === issuer).toBe(true);
        expect(await page.locator("body").innerText()).toBe("Local OAuth callback");
        const response = await exchange(server.fetch, {
          grant_type: "authorization_code",
          client_id,
          redirect_uri,
          code_verifier: verifier,
          code: params.get("code") ?? "",
        });
        expect(response.status).toBe(200);
        const pair = (await response.json()) as Pair;
        cleanup = new URLSearchParams({ client_id, token: pair.access_token });
        const call = () => invoke(server.fetch, pair.access_token);
        expect((await call()).status).toBe(200);
        await checkRegistration(page, client, applicationId, count);
        await checkPage(page, locale);
        await page.goto(issuer + "/connected-apps");
        const remove = page.getByRole("button", { name: new RegExp(client) });
        await remove.waitFor();
        await page.getByText("whoami", { exact: true }).first().waitFor();
        await checkPage(page, locale);
        await remove.click();
        const dialog = page.getByRole("alertdialog");
        await dialog.waitFor();
        await checkPage(page, locale);
        // The modal hides the background from accessibility queries before the DELETE commits.
        const [deleted] = await Promise.all([
          page.waitForResponse(
            (r) =>
              r.request().method() === "DELETE" &&
              r.url().startsWith(issuer + "/api/me/connected-apps/"),
          ),
          dialog.getByRole("button", { name: disconnect, exact: true }).click(),
        ]);
        expect(deleted.status()).toBe(204);
        await dialog.waitFor({ state: "detached" });
        await remove.waitFor({ state: "detached" });
        expect((await call()).status).toBe(401);
        expect(
          (
            await exchange(server.fetch, {
              client_id,
              grant_type: "refresh_token",
              refresh_token: pair.refresh_token,
            })
          ).status,
        ).toBe(400);
        cleanup = undefined;
      } finally {
        await context.close();
        if (cleanup)
          await server.fetch("/api/oauth/revoke", {
            method: "POST",
            headers: { "content-type": "application/x-www-form-urlencoded" },
            body: cleanup,
          });
      }
    },
    60000,
  );
});

describe.runIf(process.env.MCP_LOCAL_PORTAL === "1")("built client portal", () => {
  const openBrowser = consentFixture({ clientAccounts: true, access: [...CLIENT_SCOPES] });
  it.each(languages)(
    "client sign-in, keyboard approval and disconnect in %s",
    async (locale, disconnect) => {
      const { context, server } = await openBrowser(locale, locale !== "en");
      context.setDefaultTimeout(15000);
      try {
        await webAssets(context);
        const page = await context.newPage();
        const request = authorizationRequest(
          "ChatGPT",
          issuer,
          ["whoami", ...CLIENT_SCOPES].join(" "),
        );
        await page.goto(request.url.href);
        await login(page, locale, "client@acme.test");
        const boxes = page.getByRole("checkbox");
        const views = CLIENT_SCOPES.filter((scope) => scope.endsWith(":read"));
        expect(await boxes.count()).toBe(views.length);
        expect(await page.locator("input:checked").count()).toBe(0);
        await checkPage(page, locale);
        await page.keyboard.press("Tab");
        await page.keyboard.press("Space");
        expect(await boxes.first().isChecked()).toBe(true);
        await page.locator("summary").focus();
        await page.keyboard.press("Enter");
        expect(await boxes.count()).toBe(CLIENT_SCOPES.length);
        await page.locator('button[value="allow"]').click();
        await page.waitForURL((u) => u.origin + u.pathname === request.redirect_uri);
        const response = await exchange(server.fetch, {
          grant_type: "authorization_code",
          redirect_uri: request.redirect_uri,
          code_verifier: request.verifier,
          code: new URL(page.url()).searchParams.get("code") ?? "",
        });
        expect(response.status).toBe(200);
        const pair = (await response.json()) as Pair & { scope: string };
        expect(pair.scope).toBe("whoami my_overview:read");
        await page.goto(issuer + "/connected-apps");
        const remove = page.getByRole("button", { name: /ChatGPT/ });
        await remove.waitFor();
        await checkPage(page, locale);
        await remove.click();
        const dialog = page.getByRole("alertdialog");
        const [result] = await Promise.all([
          page.waitForResponse((r) => r.request().method() === "DELETE"),
          dialog.getByRole("button", { name: disconnect, exact: true }).click(),
        ]);
        expect(result.status()).toBe(204);
        expect((await invoke(server.fetch, pair.access_token)).status).toBe(401);
      } finally {
        await context.close();
      }
    },
  );
});
