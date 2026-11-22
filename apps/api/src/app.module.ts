import { Module, type DynamicModule } from "@nestjs/common";
import { APP_FILTER, APP_GUARD } from "@nestjs/core";
import { APP_CONFIG, type AppConfig } from "./config";
import { AuthGuard } from "./core/auth/auth.guard";
import { AuthModule } from "./core/auth/auth.module";
import { PermissionGuard } from "./core/permissions/permission.guard";
import { PermissionsModule } from "./core/permissions/permissions.module";
import { OriginGuard } from "./core/http/origin.guard";
import { DatabaseModule } from "./core/database/database.module";
import { loggingModule } from "./core/logging/logging.module";
import { ApiErrorFilter } from "./core/http/error.filter";
import { TenantGuard } from "./core/tenancy/tenant.guard";
import { AgencyController } from "./modules/agency/agency.controller";
import { AuditModule } from "./modules/audit/audit.module";
import { ClientsModule } from "./modules/clients/clients.module";
import { HealthController } from "./modules/health/health.controller";

@Module({})
export class AppModule {
  static forConfig(config: AppConfig): DynamicModule {
    return {
      module: AppModule,
      global: true,
      imports: [
        loggingModule(config),
        DatabaseModule,
        AuthModule,
        PermissionsModule,
        ClientsModule,
        AuditModule,
      ],
      controllers: [HealthController, AgencyController],
      providers: [
        { provide: APP_CONFIG, useValue: config },
        // Order matters: agency from host, then same-origin writes, then the session, then the permission.
        { provide: APP_GUARD, useClass: TenantGuard },
        { provide: APP_GUARD, useClass: OriginGuard },
        { provide: APP_GUARD, useClass: AuthGuard },
        { provide: APP_GUARD, useClass: PermissionGuard },
        { provide: APP_FILTER, useClass: ApiErrorFilter },
      ],
      exports: [APP_CONFIG],
    };
  }
}
