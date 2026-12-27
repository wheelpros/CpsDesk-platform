import type { AppConfig } from "../../../config";
import { hostCookieName } from "../sessions/session-cookie";

/** Ties the round trip through Google to the browser that started it. */
export const googleCookieName = (config: AppConfig) => hostCookieName(config, "cps_google");

/** Remembers whom Google vouched for while they fill in a sign-up request. It opens nothing else. */
export const newcomerCookieName = (config: AppConfig) =>
  hostCookieName(config, "cps_google_newcomer");
