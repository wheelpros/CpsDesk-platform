import { isProtocolRoute } from "../http/protocol-route";
import {
  createParamDecorator,
  Inject,
  Injectable,
  SetMetadata,
  UnauthorizedException,
  type CanActivate,
  type ExecutionContext,
} from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import { APP_CONFIG, type AppConfig } from "../../config";
import { apiRequestOf } from "../http/api-request";
import { SessionService, type ActiveSession } from "./sessions/session.service";
import { sessionCookieName } from "./sessions/session-cookie";

const PUBLIC = "cpsdesk:public";
/** Opens a route to people who aren't signed in. Everything else needs a session. */
export const Public = () => SetMetadata(PUBLIC, true);

/**
 * Deny by default: a route needs a live session in the host's agency unless
 * it is marked @Public(). A cookie from another agency's subdomain is never
 * found, because the lookup runs inside this agency's row-level security.
 */
@Injectable()
export class AuthGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly sessions: SessionService,
    @Inject(APP_CONFIG) private readonly config: AppConfig,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = apiRequestOf(context);
    if (isProtocolRoute(context)) return true;
    const token = request.cookies?.[sessionCookieName(this.config)];
    const auth =
      request.agency && token ? await this.sessions.resolve(request.agency.id, token) : null;
    if (auth) request.auth = auth;

    if (this.isPublic(context)) return true;
    if (!auth) throw new UnauthorizedException("Sign in to continue");
    return true;
  }

  private isPublic(context: ExecutionContext): boolean {
    return Boolean(
      this.reflector.getAllAndOverride<boolean>(PUBLIC, [context.getHandler(), context.getClass()]),
    );
  }
}

/** The signed-in person and session. Only on routes that aren't @Public(). */
export const CurrentSession = createParamDecorator(
  (_: unknown, context: ExecutionContext): ActiveSession => {
    const auth = apiRequestOf(context).auth;
    if (!auth) throw new UnauthorizedException("Sign in to continue");
    return auth;
  },
);
