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

/** Says whose sign-in waits for its two-step code. It opens nothing else. */
export const pendingCookieName = (config: AppConfig) => hostCookieName(config, "cps_pending");

/** Names the browser, not the person: it opens nothing, and outlives signing out. */
export const deviceCookieName = (config: AppConfig) => hostCookieName(config, "cps_device");
export const DEVICE_COOKIE_MS = 365 * 24 * 60 * 60 * 1000;

export function sessionCookieOptions(config: AppConfig, expiresAt?: Date): CookieSerializeOptions {
  return {
    httpOnly: true,
    secure: config.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    expires: expiresAt,
  };
}
