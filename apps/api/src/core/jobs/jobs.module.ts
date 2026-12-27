import { Global, Module, type DynamicModule } from "@nestjs/common";
import { APP_CONFIG, type AppConfig } from "../../config";
import { BullMqDelayedJobs } from "./bullmq-delayed-jobs";
import { DelayedJobs, LocalDelayedJobs } from "./delayed-jobs";

@Global()
@Module({})
export class JobsModule {
  static register(jobs?: DelayedJobs): DynamicModule {
    return {
      module: JobsModule,
      providers: [
        jobs
          ? { provide: DelayedJobs, useValue: jobs }
          : {
              provide: DelayedJobs,
              useFactory: (config: AppConfig) =>
                config.REDIS_URL ? new BullMqDelayedJobs(config.REDIS_URL) : new LocalDelayedJobs(),
              inject: [APP_CONFIG],
            },
      ],
      exports: [DelayedJobs],
    };
  }
}
