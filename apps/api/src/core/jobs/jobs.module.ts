import { Global, Module } from "@nestjs/common";
import { APP_CONFIG, type AppConfig } from "../../config";
import { BullMqDelayedJobs } from "./bullmq-delayed-jobs";
import { DelayedJobs, LocalDelayedJobs } from "./delayed-jobs";

@Global()
@Module({
  providers: [
    {
      provide: DelayedJobs,
      useFactory: (config: AppConfig) =>
        config.REDIS_URL ? new BullMqDelayedJobs(config.REDIS_URL) : new LocalDelayedJobs(),
      inject: [APP_CONFIG],
    },
  ],
  exports: [DelayedJobs],
})
export class JobsModule {}
