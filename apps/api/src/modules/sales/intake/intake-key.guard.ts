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

/** Lets in the website's server, by the key it holds. */
@Injectable()
export class IntakeKeyGuard implements CanActivate {
  constructor(@Inject(APP_CONFIG) private readonly config: AppConfig) {}

  canActivate(context: ExecutionContext): boolean {
    if (hasServerKey(apiRequestOf(context), this.config.DEMO_REQUESTS_KEY_HASH)) return true;
    throw new UnauthorizedException("A valid key is needed");
  }
}
