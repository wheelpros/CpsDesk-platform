import type { UserRow } from "../../core/auth/sessions/sessions.repository";

/**
 * A module that cares when a person comes online or goes offline, such as
 * Messages showing "online" and "last seen". Each module provides its hook
 * under LIVE_STREAM_HOOKS.
 */
export interface LiveStreamHook {
  /** Their first stream opened. */
  online(agencyId: string, user: UserRow): Promise<void>;
  /** Their last stream closed. */
  offline(agencyId: string, user: UserRow): Promise<void>;
}

export const LIVE_STREAM_HOOKS = Symbol("LIVE_STREAM_HOOKS");
