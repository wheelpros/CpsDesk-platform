import { Global, Module, type DynamicModule } from "@nestjs/common";
import { APP_CONFIG, type AppConfig } from "../../config";
import { OBJECT_STORE, type ObjectStore } from "./object-store";
import { S3ObjectStore } from "./s3-object-store";
import { StorageService } from "./storage.service";

@Global()
@Module({})
export class StorageModule {
  static register(store?: ObjectStore): DynamicModule {
    return {
      module: StorageModule,
      providers: [
        store
          ? { provide: OBJECT_STORE, useValue: store }
          : {
              provide: OBJECT_STORE,
              useFactory: (config: AppConfig) => new S3ObjectStore(config),
              inject: [APP_CONFIG],
            },
        StorageService,
      ],
      exports: [StorageService],
    };
  }
}
