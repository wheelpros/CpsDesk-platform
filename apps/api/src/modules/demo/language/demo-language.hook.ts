import type { NestFastifyApplication } from "@nestjs/platform-fastify";
import type { FastifyReply, FastifyRequest } from "fastify";
import type { AppConfig } from "../../../config";
import { demoLanguageOf, inDemoLanguage } from "./demo-language";

/**
 * Demo sites only: the sample data is stored in one language, and every JSON
 * reply shows it in the visitor's, so no page mixes Arabic and English.
 *
 * A Fastify hook on the finished body, not a Nest interceptor: an interceptor
 * would sit in front of the live stream too, and its refusals would arrive as
 * a 200 that ends at once instead of a 403.
 */
export function registerDemoLanguage(app: NestFastifyApplication, config: AppConfig) {
  if (!config.DEMO_MODE) return;
  app.getHttpAdapter().getInstance().addHook("onSend", localiseReply);
}

async function localiseReply(request: FastifyRequest, reply: FastifyReply, payload: unknown) {
  if (request.url.startsWith("/api/mcp") || request.url.startsWith("/.well-known/")) return payload;
  if (typeof payload !== "string" || !isJson(reply)) return payload;
  varyOnLanguage(reply);
  const language = demoLanguageOf(request.headers["accept-language"]);
  if (!language) return payload;
  return JSON.stringify(inDemoLanguage(JSON.parse(payload), language));
}

const isJson = (reply: FastifyReply) =>
  String(reply.getHeader("content-type") ?? "").startsWith("application/json");

/** The same address answers differently per language, so caches must keep them apart. */
function varyOnLanguage(reply: FastifyReply) {
  const current = reply.getHeader("vary");
  reply.header("vary", current ? `${String(current)}, Accept-Language` : "Accept-Language");
}
