import rateLimit from "@fastify/rate-limit";
import Fastify from "fastify";
import { ZodError } from "zod";
import { reportToConsole, type Report } from "./events.js";
import { Portals, type Portal } from "./portals/portals.js";
import { signInRoutes } from "./routes.js";
import { SharedSignIn, type Google } from "./sign-in.js";

const statusOf = (error: unknown) => {
  if (error instanceof ZodError) return 400;
  return error instanceof Error && "statusCode" in error ? Number(error.statusCode) : 500;
};

export function server(options: {
  publicUrl: string;
  google: Google;
  portals: Portal[];
  trustedProxy?: string;
  report?: Report;
}) {
  const portals = new Portals(options.portals);
  const signIn = new SharedSignIn(options.google, portals);
  const ownHost = new URL(options.publicUrl).host;

  const app = Fastify({
    trustProxy: options.trustedProxy ?? false,
    logger: false,
    bodyLimit: 8192,
    requestTimeout: 15_000,
  });

  app.addHook("onRequest", async (request, reply) => {
    reply.headers({
      "cache-control": "no-store",
      "referrer-policy": "no-referrer",
      "x-content-type-options": "nosniff",
      "content-security-policy": "default-src 'none'; frame-ancestors 'none'; base-uri 'none'",
    });
    if (request.routeOptions.url !== "/health" && request.headers.host !== ownHost)
      return reply.code(400).send({ error: "invalid_request" });
  });

  app.setNotFoundHandler((_, reply) => reply.code(404).send({ error: "not_found" }));
  app.setErrorHandler((error, _, reply) => {
    const status = statusOf(error);
    if (status === 429) return reply.code(429).send({ error: "rate_limited" });
    if (status < 500) return reply.code(status).send({ error: "invalid_request" });
    console.error("Sign-in service failure");
    return reply.code(500).send({ error: "unavailable" });
  });

  app.register(rateLimit, { global: false, timeWindow: "1 minute" });
  // The limiter attaches to routes registered after it has loaded.
  app.register(async (routes) => {
    routes.get("/health", async () => ({ status: "ok" }));
    signInRoutes(routes, { signIn, portals, report: options.report ?? reportToConsole });
  });
  return app;
}
