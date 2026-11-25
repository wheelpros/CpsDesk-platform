/* Helpers for tests that act as several of the demo people. */
import type { NestFastifyApplication } from "@nestjs/platform-fastify";
import { DEMO_PASSWORD, demoEmail } from "@cpsdesk/db";
import { hostOf, originOf, signIn } from "./test-app";

export type DemoPerson = Parameters<typeof demoEmail>[0];
type Method = "GET" | "POST" | "PUT" | "PATCH" | "DELETE";

/** Signs in as one of the demo people (client@acme.test is Northwind's owner). */
export const signInAs = (app: NestFastifyApplication, person: DemoPerson, subdomain = "acme") =>
  signIn(app, subdomain, DEMO_PASSWORD, demoEmail(person, subdomain));

export async function agencyIdOf(app: NestFastifyApplication, subdomain: string): Promise<string> {
  const res = await app.inject({ url: "/api/agency", headers: { host: hostOf(subdomain) } });
  return res.json().id;
}

/** A same-origin request from a browser on that agency's host. */
export function caller(app: NestFastifyApplication, subdomain = "acme") {
  return (cookie: string, method: Method, url: string, payload?: object) =>
    app.inject({
      method,
      url,
      payload,
      headers: { host: hostOf(subdomain), origin: originOf(subdomain), cookie },
    });
}
