import {
  ForbiddenException,
  Injectable,
  type CanActivate,
  type ExecutionContext,
} from "@nestjs/common";
import { isDirector } from "@cpsdesk/permissions";
import { apiRequestOf } from "../../../core/http/api-request";
import { OAuthService } from "../../oauth/oauth.service";

/** The Director themself on the pilot host. A delegated Settings right is not enough. */
@Injectable()
export class DirectorGuard implements CanActivate {
  constructor(private readonly oauth: OAuthService) {}

  canActivate(context: ExecutionContext) {
    const request = apiRequestOf(context);
    if (!request.agency || !request.auth) throw new ForbiddenException();
    this.oauth.checkHost(request.agency, request);
    const { kind, role } = request.auth.user;
    if (!isDirector({ kind, role })) throw new ForbiddenException();
    return true;
  }
}
