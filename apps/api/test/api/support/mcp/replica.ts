import { Module } from "@nestjs/common";
import { APP_GUARD, NestFactory } from "@nestjs/core";
import { FastifyAdapter, type NestFastifyApplication } from "@nestjs/platform-fastify";
import type Provider from "oidc-provider" with { "resolution-mode": "import" };
import type { TestApp } from "../test-app";
import cookie from "@fastify/cookie";
import { SessionService } from "../../../../src/core/auth/sessions/session.service";
import { APP_CONFIG } from "../../../../src/config";
import { DB } from "../../../../src/core/database/database.module";
import { TenantGuard } from "../../../../src/core/tenancy/tenant.guard";
import { ProbeController, PROVIDER, ON_CALL } from "./probe.controller";
import { certificate, localFetch } from "./https";
import { issuer } from "./oauth/issuer";

@Module({})
class ProbeModule {}

export async function replica(
  portal: TestApp,
  provider: Provider,
  onCall: (signal: AbortSignal) => Promise<void> = async () => {},
) {
  const https = certificate();
  const adapter = new FastifyAdapter({ https });
  await adapter.getInstance().register(cookie);
  const callback = provider.callback();
  adapter.getInstance().addHook("onRequest", async (req, reply) => {
    if (
      req.host !== new URL(issuer).host ||
      (!/^\/auth(?:\?|\/|$)/.test(req.url) &&
        !["/token", "/token/revocation", "/.well-known/oauth-authorization-server"].includes(
          req.url,
        ))
    )
      return;
    reply.hijack();
    await callback(req.raw, reply.raw);
  });
  const app = await NestFactory.create<NestFastifyApplication>(
    {
      module: ProbeModule,
      controllers: [ProbeController],
      providers: [
        { provide: ON_CALL, useValue: onCall },
        { provide: DB, useValue: portal.app.get(DB) },
        { provide: SessionService, useValue: portal.app.get(SessionService) },
        { provide: PROVIDER, useValue: provider },
        { provide: APP_CONFIG, useValue: portal.config },
        { provide: APP_GUARD, useClass: TenantGuard },
      ],
    },
    adapter,
    { logger: false, abortOnError: false },
  );
  await app.listen(0, "127.0.0.1");
  return {
    fetch: localFetch((app.getHttpServer().address() as { port: number }).port, https.cert),
    close: () => app.close(),
  };
}
