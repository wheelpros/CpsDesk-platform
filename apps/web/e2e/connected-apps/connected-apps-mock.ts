import type { Page } from "../support/fixtures";

/*
 * The connector pilot only answers on its own HTTPS site, which the local app
 * isn't, so these journeys stand in for its routes. The API's tests cover them.
 */

const connection = (n: number, applicationName: string) => ({
  id: `00000000-0000-4000-8000-00000000000${n}`,
  applicationId: `cpsdesk-${applicationName.toLowerCase()}`,
  applicationName,
  capabilities: ["whoami"],
  lastUsedAt: "2026-12-03T09:00:00.000Z",
  connectedAt: "2026-12-01T09:00:00.000Z",
  expiresAt: "2099-12-31T09:00:00.000Z",
});

type Choice = { id: string; access: string[] };
const platformId = (id: string) => id.replace(/^gateway-/, "cpsdesk-");

export async function mockConnectedApps(
  page: Page,
  options: {
    /** Connections come through the shared gateway, and Claude is not approved for it yet. */
    gateway?: boolean;
    stale?: boolean;
    empty?: boolean;
    personName?: string;
    clientAccess?: boolean;
    available?: string[];
  } = {},
) {
  const person = {
    id: "00000000-0000-4000-8000-0000000000aa",
    name: options.personName ?? "Sara Manager",
  };
  const sent: { method: string; path: string; body: unknown }[] = [];
  let rows = options.empty ? [] : [connection(1, "Claude"), connection(2, "ChatGPT")];
  if (options.gateway) rows = [{ ...connection(1, "ChatGPT"), applicationId: "gateway-chatgpt" }];
  let revision = 1;
  let clientsEnabled = options.clientAccess;
  let staffEnabled = true;
  let allowed: Choice[] = ["cpsdesk-claude", "cpsdesk-chatgpt"]
    .filter((id) => !options.gateway || id === "cpsdesk-chatgpt")
    .map((id) => ({ id, access: [] }));
  const chosen = (id: string) => allowed.find((app) => app.id === id);

  const list = () => ({ total: rows.length, page: 1, pageSize: 10 });
  const policy = () => ({
    revision,
    staffEnabled,
    clientsEnabled,
    available: options.available ?? [],
    applications: ["ChatGPT", "Claude"].map((name) => ({
      id: `cpsdesk-${name.toLowerCase()}`,
      name,
      access: chosen(`cpsdesk-${name.toLowerCase()}`)?.access ?? [],
      allowed: !!chosen(`cpsdesk-${name.toLowerCase()}`),
      connections: rows.filter(
        (row) => platformId(row.applicationId) === "cpsdesk-" + name.toLowerCase(),
      ).length,
    })),
    people: rows.length ? [{ ...person, connections: rows.length }] : [],
    connections: rows.length,
  });

  await page.route(/\/api\/(me|settings)\/connected-apps/, async (route) => {
    const request = route.request();
    const { pathname, searchParams } = new URL(request.url());
    if (pathname.endsWith("/registration-status"))
      return route.fulfill({
        json: {
          enabled: true,
          applications: [
            { applicationId: "cpsdesk-chatgpt", status: options.gateway ? "invalid" : "active" },
            { applicationId: "cpsdesk-claude", status: "suspended" },
          ],
        },
      });
    if (pathname.endsWith("/activity"))
      return route.fulfill({
        json: {
          items: [
            {
              id: person.id,
              actorName: person.name,
              application: "ChatGPT",
              operation: "whoami",
              outcome: "success",
              durationMs: 3,
              createdAt: "2026-12-03T09:00:00.000Z",
            },
          ],
          total: 1,
          pageSize: 10,
          page: 1,
        },
      });
    const method = request.method();
    const body = request.postDataJSON() as unknown;
    if (method !== "GET") sent.push({ method, path: pathname, body });
    const conflict = {
      status: 409,
      json: { error: { code: "conflict", message: "These settings changed" } },
    };

    if (method === "DELETE") {
      rows = rows.filter((row) => !pathname.endsWith(row.id));
      return route.fulfill({ status: 204 });
    }
    if (method !== "GET" && options.stale) {
      revision += 1;
      return route.fulfill(conflict);
    }
    if (method === "POST") {
      const disconnected = rows.length;
      rows = [];
      return route.fulfill({ json: { disconnected, revision: ++revision } });
    }
    if (method === "PUT") {
      const update = body as {
        staffEnabled: boolean;
        clientsEnabled?: boolean;
        applications: Choice[];
      };
      ({ staffEnabled, clientsEnabled, applications: allowed } = update);
      const kept = rows.filter((row) => staffEnabled && chosen(platformId(row.applicationId)));
      const disconnected = rows.length - kept.length;
      rows = kept;
      revision += 1;
      return route.fulfill({ json: { policy: policy(), disconnected } });
    }
    if (pathname.startsWith("/api/me/"))
      return route.fulfill({ json: { items: rows, ...list(), enabled: staffEnabled } });
    if (pathname.endsWith("/connections")) {
      const app = searchParams.get("applicationId");
      const user = searchParams.get("userId");
      const items = rows
        .filter(
          (row) => (!app || platformId(row.applicationId) === app) && (!user || user === person.id),
        )
        .map((row) => ({ ...row, person }));
      return route.fulfill({ json: { ...list(), items, total: items.length } });
    }
    return route.fulfill({ json: policy() });
  });

  return sent;
}
