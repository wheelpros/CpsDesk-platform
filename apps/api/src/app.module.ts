import { Module, type DynamicModule } from "@nestjs/common";
import { APP_FILTER, APP_GUARD } from "@nestjs/core";
import { APP_CONFIG, type AppConfig } from "./config";
import { DatabaseModule } from "./core/database/database.module";
import { loggingModule } from "./core/logging/logging.module";
import { ApiErrorFilter } from "./core/http/error.filter";
import { TenantGuard } from "./core/tenancy/tenant.guard";
import { AgencyController } from "./modules/agency/agency.controller";
import { ClientsModule } from "./modules/clients/clients.module";
import { HealthController } from "./modules/health/health.controller";

@Module({})
export class AppModule {
  static forConfig(config: AppConfig): DynamicModule {
    return {
      module: AppModule,
      global: true,
      imports: [loggingModule(config), DatabaseModule, ClientsModule],
      controllers: [HealthController, AgencyController],
      providers: [
        { provide: APP_CONFIG, useValue: config },
        { provide: APP_GUARD, useClass: TenantGuard },
        { provide: APP_FILTER, useClass: ApiErrorFilter },
      ],
      exports: [APP_CONFIG],
    };
  }
}
