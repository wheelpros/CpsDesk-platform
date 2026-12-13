import {
  Inject,
  Injectable,
  NotFoundException,
  ForbiddenException,
  type OnModuleDestroy,
} from "@nestjs/common";
import { Redis } from "ioredis";
import type { AgencyRow, Db } from "@cpsdesk/db";
import { APP_CONFIG, type AppConfig } from "../../config";
import { DB } from "../../core/database/database.module";
import { closeRedis } from "../../core/realtime/close-redis";
import { createIssuer } from "./issuer";
import type { FastifyRequest } from "fastify";

@Injectable()
export class PilotService implements OnModuleDestroy {
  readonly redis: Redis;
  readonly issuer: string;
  readonly resource: string;
  private current?: { id: string; provider: ReturnType<typeof createIssuer> };
  constructor(
    @Inject(DB) private db: Db,
    @Inject(APP_CONFIG) private config: AppConfig,
  ) {
    this.redis = new Redis(config.REDIS_URL!, {
      maxRetriesPerRequest: 1,
      connectTimeout: 1500,
      commandTimeout: 3000,
    });
    this.issuer = "https://demo." + config.BASE_DOMAIN;
    this.resource = this.issuer + "/api/mcp";
  }
  async provider(agency: AgencyRow, req: FastifyRequest) {
    if (agency.subdomain !== "demo" || "https://" + req.host.toLowerCase() !== this.issuer)
      throw new NotFoundException("Not found");
    if (
      req.headers.origin !== undefined &&
      req.headers.origin !== this.issuer &&
      req.method !== "GET"
    )
      throw new ForbiddenException();
    if (this.current?.id !== agency.id) {
      this.current = {
        id: agency.id,
        provider: createIssuer(this.db, this.redis, {
          agencyId: agency.id,
          issuer: this.issuer,
          secret: this.config.MCP_COOKIE_SECRET!,
        }),
      };
      this.current.provider.catch(() => {
        this.current = undefined;
      });
    }
    return this.current.provider;
  }
  async onModuleDestroy() {
    await closeRedis(this.redis);
  }
}
