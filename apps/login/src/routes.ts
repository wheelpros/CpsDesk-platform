import { sharedSignInAuthorizeQuery, sharedSignInTokenRequest } from "@cpsdesk/contracts";
import type { FastifyInstance } from "fastify";
import { z } from "zod";
import type { Report } from "./events.js";
import type { Portals } from "./portals/portals.js";
import type { SharedSignIn } from "./sign-in.js";

/** Requests per minute from one address. A portal's server makes every one of its token requests. */
const BROWSER_LIMIT = { rateLimit: { max: 90 } };
const PORTAL_LIMIT = { rateLimit: { max: 600 } };

/** Google adds its own parameters, so unknown ones are ignored here. */
const callbackQuery = z.object({
  state: z.string().min(1).max(512),
  code: z.string().min(1).max(2048).optional(),
});

/** Without a usable header this is empty, which matches no portal. */
const bearerKey = (header = "") => /^Bearer ([\w-]{43})$/.exec(header)?.[1] ?? "";

export function signInRoutes(
  app: FastifyInstance,
  { signIn, portals, report }: { signIn: SharedSignIn; portals: Portals; report: Report },
) {
  app.get("/authorize", { config: BROWSER_LIMIT }, async (request, reply) => {
    const query = sharedSignInAuthorizeQuery.parse(request.query);
    const url = signIn.authorize(query);
    if (!url) return reply.callNotFound();
    report({ step: "authorize", portal: query.portal, outcome: "sent_to_google" });
    return reply.redirect(url.toString(), 302);
  });

  app.get("/callback", { config: BROWSER_LIMIT }, async (request, reply) => {
    const { state, code } = callbackQuery.parse(request.query);
    const back = signIn.callback(state, code);
    if (!back) return reply.callNotFound();
    report({ step: "callback", portal: back.portal.id, outcome: code ? "answered" : "cancelled" });
    return reply.redirect(back.location.toString(), 302);
  });

  app.post("/token", { config: PORTAL_LIMIT }, async (request, reply) => {
    const body = sharedSignInTokenRequest.parse(request.body);
    const portal = portals.authenticate(body.portal, bearerKey(request.headers.authorization));
    if (!portal) return reply.code(401).send({ error: "unauthorized" });

    const answered = (outcome: string) => report({ step: "token", portal: portal.id, outcome });
    let identity;
    try {
      identity = await signIn.exchange(portal, body);
    } catch {
      answered("google_refused");
      return reply.code(502).send({ error: "google_refused" });
    }
    if (!identity) {
      answered("other_portal");
      return reply.code(403).send({ error: "other_portal" });
    }
    answered("signed_in");
    return identity;
  });
}
