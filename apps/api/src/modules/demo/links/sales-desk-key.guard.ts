import {
  Inject,
  Injectable,
  UnauthorizedException,
  type CanActivate,
  type ExecutionContext,
} from "@nestjs/common";
import { APP_CONFIG, type AppConfig } from "../../../config";
import { hasServerKey } from "../../../core/auth/server-key";
import { apiRequestOf } from "../../../core/http/api-request";
import { notFound } from "../../../core/http/not-found";
import { isMainDemo } from "../demo-site";

/** Lets in the sales desk's server, by the key it holds, and only on the main demo's address. */
@Injectable()
export class SalesDeskKeyGuard implements CanActivate {
  constructor(@Inject(APP_CONFIG) private readonly config: AppConfig) {}

  canActivate(context: ExecutionContext): boolean {
    const request = apiRequestOf(context);
    if (!request.agency || !isMainDemo(this.config, request.agency)) throw notFound();
    if (hasServerKey(request, this.config.DEMO_DESK_KEY_HASH)) return true;
    throw new UnauthorizedException("A valid key is needed");
  }
}
