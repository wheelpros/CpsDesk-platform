import { randomUUID } from "node:crypto";
import type { APIRequestContext } from "@playwright/test";
import type { DemoRequestPage, NewDemoRequest } from "@cpsdesk/contracts";
import strings from "../../src/features/sales/site/sales-strings.json" with { type: "json" };
import { api } from "../settings/settings-pages";
import { agencyUrl } from "../support/environment";
import { expect, type Page } from "../support/fixtures";
import { serverKey } from "../support/server-keys";

/** The agency that plays the sales desk; see playwright.config.ts. */
export const DESK = "acme";

export const m = strings.sales;

export function salesUrl(path = "/") {
  const url = new URL(agencyUrl(DESK, path));
  url.port = String(Number(url.port) + 30);
  return url.href;
}

/** A visitor's filled-in form, handed over the way the website's server does. */
export async function sendRequest(
  request: APIRequestContext,
  values: Partial<NewDemoRequest> = {},
): Promise<NewDemoRequest> {
  const visitor = {
    name: `Layla ${randomUUID().slice(0, 8)}`,
    company: "Haddad Legal",
    email: "layla@haddad.example",
    phone: "020 7946 0101",
    businessType: "law_firm" as const,
    message: "Can our clients follow their cases online?",
    ...values,
  };
  const { port } = new URL(salesUrl());
  const answer = await request.post(`http://localhost:${port}/api/sales/intake`, {
    headers: {
      host: new URL(salesUrl()).host,
      authorization: `Bearer ${serverKey("requests")}`,
    },
    data: visitor,
  });
  expect(answer.status(), await answer.text()).toBe(204);
  return visitor;
}

/** Leaves nothing behind for the other runs' counts. */
export async function forgetRequest(page: Page, name: string) {
  const found = await api<DemoRequestPage>(page, "GET", `/sales/requests?search=${name}`);
  for (const { id } of found.items) await api(page, "DELETE", `/sales/requests/${id}`);
}
