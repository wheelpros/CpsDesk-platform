import {
  ForbiddenException,
  Injectable,
  SetMetadata,
  type CanActivate,
  type ExecutionContext,
} from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import type { Permission } from "@cpsdesk/permissions";
import { apiRequestOf } from "../http/api-request";
import { PermissionService } from "./permission.service";

const REQUIRED = "cpsdesk:permission";

/** The route needs this permission, decided fresh on every request. */
export const RequirePermission = (permission: Permission) => SetMetadata(REQUIRED, permission);

/**
 * Runs after AuthGuard. A route without @RequirePermission only needs a
 * session; one with it also needs the key, so clients (who hold none) and
 * staff without it get a 403.
 */
@Injectable()
export class PermissionGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly permissions: PermissionService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const required = this.reflector.getAllAndOverride<Permission | undefined>(REQUIRED, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (!required) return true;

    const request = apiRequestOf(context);
    if (!request.agency || !request.auth) throw new ForbiddenException("You can't do that");
    if (!(await this.permissions.can(request.agency.id, request.auth.user, required))) {
      throw new ForbiddenException("You don't have permission to do that");
    }
    return true;
  }
}
