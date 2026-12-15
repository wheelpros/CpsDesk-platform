import type { CookieSerializeOptions } from "@fastify/cookie";
import type { AppConfig } from "../../../config";

/**
 * In production a cookie is "__Host-" prefixed: Secure, path "/", and no
 * Domain, so it belongs to exactly one agency's subdomain and can't be set
 * or read by a sibling subdomain. Plain-HTTP development drops the prefix.
 */
export const hostCookieName = (config: Pick<AppConfig, "NODE_ENV">, name: string): string =>
  config.NODE_ENV === "production" ? `__Host-${name}` : name;

export const sessionCookieName = (config: AppConfig) => hostCookieName(config, "cps_session");

export function sessionCookieOptions(config: AppConfig, expiresAt?: Date): CookieSerializeOptions {
  return {
    httpOnly: true,
    secure: config.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    expires: expiresAt,
  };
}
