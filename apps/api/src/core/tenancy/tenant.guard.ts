import {
  createParamDecorator,
  Inject,
  Injectable,
  NotFoundException,
  SetMetadata,
  type CanActivate,
  type ExecutionContext,
} from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import { agencyBySubdomain, type Db } from "@cpsdesk/db";
import { APP_CONFIG, type AppConfig } from "../../config";
import { DB } from "../database/database.module";
import { apiRequestOf } from "../http/api-request";
import { agencySubdomainFromHost } from "./host";

const NO_TENANT = "cpsdesk:no-tenant";
/** For the few routes that answer on any host, such as the health check. */
export const NoTenant = () => SetMetadata(NO_TENANT, true);

/**
 * Every route belongs to the agency named by the host, unless marked
 * @NoTenant(). An unknown host gets the same 404 as an unknown page, so the
 * API doesn't confirm which agencies exist.
 */
@Injectable()
export class TenantGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    @Inject(DB) private readonly db: Db,
    @Inject(APP_CONFIG) private readonly config: AppConfig,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    if (isNoTenant(this.reflector, context)) return true;

    const request = apiRequestOf(context);
    const subdomain = agencySubdomainFromHost(request.host, this.config.BASE_DOMAIN);
    const agency = subdomain ? await agencyBySubdomain(this.db, subdomain) : null;
    if (!agency) throw new NotFoundException("Not found");

    request.agency = agency;
    return true;
  }
}

function isNoTenant(reflector: Reflector, context: ExecutionContext): boolean {
  return Boolean(
    reflector.getAllAndOverride<boolean>(NO_TENANT, [context.getHandler(), context.getClass()]),
  );
}

/** The agency the TenantGuard resolved for this request. */
export const CurrentAgency = createParamDecorator((_: unknown, context: ExecutionContext) => {
  const agency = apiRequestOf(context).agency;
  if (!agency) throw new Error("CurrentAgency used on a @NoTenant() route");
  return agency;
});
