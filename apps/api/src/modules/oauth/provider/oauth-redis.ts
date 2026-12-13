import { Injectable, Inject, type OnModuleDestroy } from "@nestjs/common";
import { Redis } from "ioredis";
import { APP_CONFIG, type AppConfig } from "../../../config";
import { closeRedis } from "../../../core/realtime/close-redis";
import { hashToken } from "../../../core/auth/tokens";

export const oauthKey = (agency: string, kind: string, id: string) =>
  "mcp:" + agency + ":" + kind + ":" + hashToken(id);

@Injectable()
export class OAuthRedis implements OnModuleDestroy {
  readonly client: Redis;
  constructor(@Inject(APP_CONFIG) config: AppConfig) {
    this.client = new Redis(config.REDIS_URL!, {
      maxRetriesPerRequest: 1,
      connectTimeout: 1500,
      commandTimeout: 3000,
    });
  }
  async onModuleDestroy() {
    await closeRedis(this.client);
  }
}
