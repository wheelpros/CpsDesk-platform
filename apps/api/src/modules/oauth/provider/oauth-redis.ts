import { Injectable, Inject, Logger, type OnModuleDestroy } from "@nestjs/common";
import { Redis } from "ioredis";
import { APP_CONFIG, type AppConfig } from "../../../config";
import { closeRedis } from "../../../core/realtime/close-redis";
import { hashToken } from "../../../core/auth/tokens";

export const oauthKey = (agency: string, kind: string, id: string) =>
  "mcp:" + agency + ":" + kind + ":" + hashToken(id);

@Injectable()
export class OAuthRedis implements OnModuleDestroy {
  private readonly logger = new Logger(OAuthRedis.name);
  readonly client: Redis;
  constructor(@Inject(APP_CONFIG) config: AppConfig) {
    this.client = new Redis(config.REDIS_URL!, {
      // Never reissue an ambiguous consume/decision after the socket reconnects.
      enableOfflineQueue: false,
      autoResendUnfulfilledCommands: false,
      maxRetriesPerRequest: 1,
      connectTimeout: 1500,
      commandTimeout: 1000,
    });
    this.client.on("error", () => this.logger.warn({ event: "oauth_redis_error" }));
    this.client.on("ready", () => this.logger.log({ event: "oauth_redis_ready" }));
  }
  async onModuleDestroy() {
    await closeRedis(this.client);
  }
}
