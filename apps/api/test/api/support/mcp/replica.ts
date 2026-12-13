import { Module } from "@nestjs/common";
import { APP_GUARD, NestFactory } from "@nestjs/core";
import { FastifyAdapter, type NestFastifyApplication } from "@nestjs/platform-fastify";

import type { TestApp } from "../test-app";
import { SessionService } from "../../../../src/core/auth/sessions/session.service";
import { APP_CONFIG } from "../../../../src/config";
import { DB } from "../../../../src/core/database/database.module";
import { TenantGuard } from "../../../../src/core/tenancy/tenant.guard";
import { AuthGuard } from "../../../../src/core/auth/auth.guard";
import { OriginGuard } from "../../../../src/core/http/origin.guard";
import { registerSecurity } from "../../../../src/core/http/security";
import { PilotModule } from "../../../../src/modules/mcp/pilot.module";
import { ON_CALL } from "../../../../src/modules/mcp/mcp.controller";
import { discoveryPaths } from "../../../../src/modules/mcp/pilot-http";
import { certificate, localFetch } from "./https";
@Module({})
class TestModule {}
export async function replica(
  portal: TestApp,
  onCall: (signal: AbortSignal) => Promise<void> = async () => {},
) {
  const https = certificate();
  const adapter = new FastifyAdapter({ https });
  const app = await NestFactory.create<NestFastifyApplication>(
    {
      module: TestModule,
      global: true,
      imports: [PilotModule],
      providers: [
        { provide: DB, useValue: portal.app.get(DB) },
        { provide: SessionService, useValue: portal.app.get(SessionService) },
        { provide: APP_CONFIG, useValue: portal.config },
        { provide: ON_CALL, useValue: onCall },
        ...[TenantGuard, OriginGuard, AuthGuard].map((useClass) => ({
          provide: APP_GUARD,
          useClass,
        })),
      ],
      exports: [DB, SessionService, APP_CONFIG, ON_CALL],
    },
    adapter,
    { logger: false, abortOnError: false },
  );
  for (const callback of ["/connector_platform_oauth_redirect", "/api/mcp/auth_callback"])
    adapter.getInstance().get(callback, async () => "Local OAuth callback");
  await registerSecurity(app, portal.config);

  app.setGlobalPrefix("api", { exclude: discoveryPaths });
  await app.listen(0, "127.0.0.1");
  return {
    port: (app.getHttpServer().address() as { port: number }).port,
    fetch: localFetch((app.getHttpServer().address() as { port: number }).port, https.cert),
    close: () => app.close(),
  };
}
