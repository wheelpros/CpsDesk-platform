import { Global, Module, type DynamicModule } from "@nestjs/common";
import { APP_CONFIG, pushKeys, type AppConfig } from "../../config";
import { PushDelivery } from "./push-delivery";
import { NoPushSender, PushSender, WebPushSender } from "./push-sender";
import { PushSubscriptionsRepository } from "./push-subscriptions.repository";
import { PushSubscriptionsService } from "./push-subscriptions.service";
import { PushController } from "./push.controller";

@Global()
@Module({})
export class PushModule {
  static register(sender?: PushSender): DynamicModule {
    return {
      module: PushModule,
      controllers: [PushController],
      providers: [
        PushSubscriptionsRepository,
        PushSubscriptionsService,
        PushDelivery,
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
      exports: [PushSender, PushDelivery],
    };
  }
}
