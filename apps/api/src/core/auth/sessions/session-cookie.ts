import type { CookieSerializeOptions } from "@fastify/cookie";
import type { AppConfig } from "../../../config";

/**
 * In production the cookie is "__Host-" prefixed: Secure, path "/", and no
 * Domain, so it belongs to exactly one agency's subdomain and can't be set
 * or read by a sibling subdomain. Plain-HTTP development drops the prefix.
 */
export function sessionCookieName(config: AppConfig): string {
  return config.NODE_ENV === "production" ? "__Host-cps_session" : "cps_session";
}

export function sessionCookieOptions(config: AppConfig, expiresAt?: Date): CookieSerializeOptions {
  return {
    httpOnly: true,
    secure: config.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    expires: expiresAt,
  };
}
