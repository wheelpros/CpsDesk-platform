import { isProtocolRoute } from "./protocol-route";
import {
  ForbiddenException,
  Injectable,
  type CanActivate,
  type ExecutionContext,
} from "@nestjs/common";
import { apiRequestOf } from "./api-request";

const SAFE_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);

/**
 * Cross-site request forgery guard. A write must come from a page on the
 * same host: browsers always send Origin on POST/PUT/PATCH/DELETE, and a
 * page on another site (or another agency's subdomain) can't fake it.
 * Together with SameSite=Lax cookies this needs no CSRF token.
 */
@Injectable()
export class OriginGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request = apiRequestOf(context);
    if (SAFE_METHODS.has(request.method)) return true;

    const origin = request.headers.origin;
    if (isProtocolRoute(context) && origin === undefined) return true;
    if (!origin || hostOf(origin) !== request.host.toLowerCase()) {
      throw new ForbiddenException("This request must come from the portal itself");
    }
    return true;
  }
}

function hostOf(origin: string): string | null {
  try {
    return new URL(origin).host.toLowerCase();
  } catch {
    return null;
  }
}
