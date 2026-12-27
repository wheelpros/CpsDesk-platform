import type { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";
import { z } from "zod";
import { appName, tokens, type Connections } from "../connections/connection.repository.js";
import {
  authorizationServer,
  clients,
  documentFor,
  identify,
  origin,
  resource,
  scopes,
  verifyClient,
} from "./profiles.js";
import type { Portal } from "../portal/portal.js";
import type { Registry } from "../companies/registry.repository.js";
import type { Remote } from "../portal/transport.js";
import { digest, nonce, type Tickets } from "../connections/vault.js";
import { handoff, page } from "../pages.js";
import { limits } from "../rate.js";

interface Services {
  tickets: Tickets;
  registry: Registry;
  portal: Portal;
  connections: Connections;
  remote: Remote;
}
const text = z.string().min(1).max(2048);
// Room for every area, which already takes over 1,000 characters.
const scopeText = z.string().min(1).max(4096);
const challenge = z.string().regex(/^[\w-]{43}$/);
const start = z.object({
  client_id: text,
  redirect_uri: text,
  resource: z.literal(resource),
  state: text,
  response_type: z.literal("code"),
  code_challenge_method: z.literal("S256"),
  code_challenge: challenge,
  scope: scopeText.default("whoami"),
});
const request = z.object({ app: appName, state: text, challenge, scope: scopeText });
type Authorization = z.infer<typeof request>;
const company = z.object({ id: z.uuid(), host: text, revision: z.number() });
const pending = request.extend({ company, verifier: challenge });
const approved = request.extend({ company, proof: tokens });
const destination = (auth: Authorization, fields: Record<string, string>) =>
  clients[auth.app].redirect +
  "?" +
  new URLSearchParams({ ...fields, state: auth.state, iss: origin });
const invalid = (reply: FastifyReply, error = "invalid_request") => reply.code(400).send({ error });
const cookie = { path: "/", sameSite: "lax", secure: true, httpOnly: true, maxAge: 600 } as const;

// A stolen URL alone must never complete sign-in in a different browser.
async function issueForm(tickets: Tickets, reply: FastifyReply, type: string, value: unknown) {
  const secret = nonce();
  const ticket = await tickets.issue(type + ":" + digest(secret), value);
  reply.setCookie("__Host-cps-" + ticket, secret, cookie);
  return ticket;
}
async function useForm<T>(
  tickets: Tickets,
  req: FastifyRequest,
  reply: FastifyReply,
  type: string,
  ticket: string,
  schema: z.ZodType<T>,
) {
  const key = "__Host-cps-" + ticket;
  const secret = req.cookies[key];
  if (!secret) return;
  reply.clearCookie(key, { path: "/", secure: true, httpOnly: true, sameSite: "lax" });
  return tickets.take(type + ":" + digest(secret), ticket, schema);
}
export function oauth(
  server: FastifyInstance,
  { tickets, registry, portal, connections, remote }: Services,
) {
  server.get("/.well-known/oauth-authorization-server", async () => authorizationServer);
  for (const path of [
    "/.well-known/oauth-protected-resource",
    "/.well-known/oauth-protected-resource/mcp",
  ]) {
    server.get(path, async () => ({
      resource,
      authorization_servers: [origin],
      scopes_supported: scopes,
      bearer_methods_supported: ["header"],
    }));
  }
  for (const app of appName.options)
    server.get("/oauth/" + app + ".json", { config: { rateLimit: limits.oauth } }, async () =>
      documentFor(app),
    );
  async function prompt(
    req: FastifyRequest,
    reply: FastifyReply,
    auth: Authorization,
    failed = false,
  ) {
    const ticket = await issueForm(tickets, reply, "choice", auth);
    return reply
      .code(failed ? 400 : 200)
      .type("text/html")
      .send(page(req.headers["accept-language"], { ticket, app: auth.app, failed }));
  }
  server.get("/oauth/authorize", { config: { rateLimit: limits.oauth } }, async (req, reply) => {
    const input = start.parse(req.query);
    const app = identify(input.client_id);
    if (!app || clients[app].redirect !== input.redirect_uri) return invalid(reply);
    if (!(await verifyClient(remote, app, AbortSignal.timeout(3500))))
      return invalid(reply, "invalid_client");
    const auth = { app, scope: input.scope, challenge: input.code_challenge, state: input.state };
    const requested = auth.scope.split(" ");
    if (!requested.includes("whoami") || !requested.every((s) => scopes.includes(s)))
      return reply.redirect(destination(auth, { error: "invalid_scope" }));
    return prompt(req, reply, auth);
  });
  server.post("/oauth/company", { config: { rateLimit: limits.oauth } }, async (req, reply) => {
    if (req.headers.origin !== origin) return invalid(reply);
    const form = z
      .strictObject({ ticket: challenge, company: z.string().max(1024) })
      .parse(req.body);
    const auth = await useForm(tickets, req, reply, "choice", form.ticket, request);
    if (!auth) return invalid(reply);
    const target = await registry.lookup(form.company);
    if (!target) return prompt(req, reply, auth, true);
    const plan = await portal
      .authorize(target.host, auth.app, auth.scope.split(" "), AbortSignal.timeout(4000))
      .catch(() => undefined);
    if (!plan) return prompt(req, reply, auth, true);
    const verifier = nonce();
    const state = await issueForm(tickets, reply, "portal", {
      ...auth,
      scope: plan.scope,
      company: target,
      verifier,
    });
    return reply.redirect(plan.url(state, verifier), 303);
  });
  server.get(
    "/oauth/callback/:app",
    { config: { rateLimit: limits.oauth } },
    async (req, reply) => {
      const { app } = z.object({ app: appName }).parse(req.params);
      const query = z
        .object({ state: challenge, iss: text, code: text.optional(), error: text.optional() })
        .parse(req.query);
      const auth = await useForm(tickets, req, reply, "portal", query.state, pending);
      if (
        !auth ||
        auth.app !== app ||
        query.iss !== "https://" + auth.company.host ||
        !(await registry.current(auth.company))
      )
        return invalid(reply);
      const back = (fields: Record<string, string>) =>
        reply
          .header("referrer-policy", "no-referrer")
          .type("text/html")
          .send(handoff(req.headers["accept-language"] ?? "", app, destination(auth, fields)));
      if (!query.code || query.error) return back({ error: "access_denied" });
      const proof = await portal.redeem(
        auth.company.host,
        app,
        auth.scope,
        query.code,
        auth.verifier,
        AbortSignal.timeout(5500),
      );
      if (!proof) return back({ error: "access_denied" });
      return back({ code: await tickets.issue("code", { ...auth, proof }, 90) });
    },
  );
  server.post("/oauth/token", { config: { rateLimit: limits.oauth } }, async (req, reply) => {
    if (req.headers.authorization) return invalid(reply, "invalid_client");
    const form = z
      .object({
        client_id: text,
        grant_type: text,
        resource: z.literal(resource).optional(),
        client_secret: z.never().optional(),
      })
      .parse(req.body);
    const app = identify(form.client_id);
    if (!app) return invalid(reply, "invalid_client");
    if (form.grant_type === "refresh_token") {
      const input = z.object({ refresh_token: text, scope: z.never().optional() }).parse(req.body);
      const pair = await connections.refresh(input.refresh_token, app);
      return pair ?? invalid(reply, "invalid_grant");
    }
    if (form.grant_type !== "authorization_code") return invalid(reply, "unsupported_grant_type");
    const input = z
      .object({
        code: challenge,
        redirect_uri: text,
        code_verifier: z.string().regex(/^[\w.~-]{43,128}$/),
      })
      .parse(req.body);
    const auth = await tickets.take("code", input.code, approved);
    if (
      !auth ||
      auth.app !== app ||
      input.redirect_uri !== clients[app].redirect ||
      digest(input.code_verifier) !== auth.challenge
    )
      return invalid(reply, "invalid_grant");
    return (
      (await connections.create(auth.company, app, auth.proof)) ?? invalid(reply, "invalid_grant")
    );
  });
  server.post("/oauth/revoke", { config: { rateLimit: limits.oauth } }, async (req, reply) => {
    const form = z
      .object({ client_id: text, token: text, client_secret: z.never().optional() })
      .parse(req.body);
    const app = identify(form.client_id);
    if (!app || req.headers.authorization) return invalid(reply, "invalid_client");
    const removed = await connections.revoke(form.token, app);
    if (removed) await portal.disconnect(removed.host, app, removed.refresh).catch(() => false);
    return reply.code(200).send();
  });
}
