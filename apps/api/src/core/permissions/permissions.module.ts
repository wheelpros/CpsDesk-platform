import { Global, Module } from "@nestjs/common";
import { PermissionService } from "./permission.service";
import { PermissionsRepository } from "./permissions.repository";

@Global()
@Module({
  providers: [PermissionService, PermissionsRepository],
  exports: [PermissionService, PermissionsRepository],
})
export class PermissionsModule {}
