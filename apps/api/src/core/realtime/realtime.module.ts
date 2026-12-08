import { Global, Module } from "@nestjs/common";
import { APP_CONFIG, type AppConfig } from "../../config";
import { LiveBus, LocalLiveBus } from "./live-bus";
import { LocalPresenceTracker, PresenceTracker } from "./presence";
import { RedisLiveBus } from "./redis-live-bus";
import { RedisPresenceTracker } from "./redis-presence";

/** Live events and presence: through Redis when REDIS_URL is set, in memory otherwise. */
@Global()
@Module({
  providers: [
    {
      provide: LiveBus,
      inject: [APP_CONFIG],
      useFactory: (config: AppConfig) =>
        config.REDIS_URL ? new RedisLiveBus(config.REDIS_URL) : new LocalLiveBus(),
    },
    {
      provide: PresenceTracker,
      inject: [APP_CONFIG],
      useFactory: (config: AppConfig) =>
        config.REDIS_URL ? new RedisPresenceTracker(config.REDIS_URL) : new LocalPresenceTracker(),
    },
  ],
  exports: [LiveBus, PresenceTracker],
})
export class RealtimeModule {}
