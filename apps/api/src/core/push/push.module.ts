import { Global, Module, type DynamicModule } from "@nestjs/common";
import { APP_CONFIG, pushKeys, type AppConfig } from "../../config";
import { NoPushSender, PushSender, WebPushSender } from "./push-sender";

@Global()
@Module({})
export class PushModule {
  static register(sender?: PushSender): DynamicModule {
    return {
      module: PushModule,
      providers: [
        sender
          ? { provide: PushSender, useValue: sender }
          : {
              provide: PushSender,
              useFactory: (config: AppConfig) => {
                const keys = pushKeys(config);
                return keys ? new WebPushSender(keys) : new NoPushSender();
              },
              inject: [APP_CONFIG],
            },
      ],
      exports: [PushSender],
    };
  }
}
