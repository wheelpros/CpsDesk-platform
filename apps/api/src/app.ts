import { registerIngress } from "./modules/mcp/limits/ingress";
import { OAuthRedis } from "./modules/oauth/provider/oauth-redis";
import { discoveryPaths } from "./modules/oauth/discovery/discovery";
import "reflect-metadata";
import multipart from "@fastify/multipart";
import { NestFactory } from "@nestjs/core";
import { FastifyAdapter, type NestFastifyApplication } from "@nestjs/platform-fastify";
import { Logger } from "nestjs-pino";
import { AppModule, type AppOptions } from "./app.module";
import type { AppConfig } from "./config";
import { registerSecurity } from "./core/http/security";
import { assignRequestId } from "./core/logging/request-id";
import { registerDemoLanguage } from "./modules/demo/language/demo-language.hook";
import { ineffectiveSwitches } from "./modules/oauth/mcp-switches";

const BODY_LIMIT_BYTES = 1_000_000;

/** Builds the API; main.ts listens on it, tests call inject() on it. */
export async function createApp(
  config: AppConfig,
  options: AppOptions = {},
): Promise<NestFastifyApplication> {
  const adapter = new FastifyAdapter({
    trustProxy: config.TRUST_PROXY,
    bodyLimit: BODY_LIMIT_BYTES,
    genReqId: assignRequestId,
  });
  const app = await NestFactory.create<NestFastifyApplication>(
    AppModule.forConfig(config, options),
    adapter,
    { bufferLogs: true },
  );
  app.useLogger(app.get(Logger));
  for (const { name, missing } of ineffectiveSwitches(config))
    app
      .get(Logger)
      .warn(
        { event: "mcp_switch_ineffective", name, missing },
        "Connected app switch has no effect",
      );
  if (config.MCP_PILOT) registerIngress(adapter.getInstance(), config, app.get(OAuthRedis).client);
  await registerSecurity(app, config);
  registerDemoLanguage(app, config);
  // Uploads (profile photos) only; each route sets its own size limit.
  await app.register(multipart);

  app.setGlobalPrefix("api", { exclude: config.MCP_PILOT ? discoveryPaths : [] });
  app.enableShutdownHooks();
  await app.init();
  await app.getHttpAdapter().getInstance().ready();
  return app;
}
