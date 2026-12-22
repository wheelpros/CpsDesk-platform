import { Injectable } from "@nestjs/common";
import type { Actor } from "@cpsdesk/db";
import type { DeviceStanding } from "../devices/known-devices.repository";
import { SessionsRepository, type SessionRow, type UserRow } from "./sessions.repository";
import { hashToken, newToken } from "../tokens";
import type { Browser } from "./browser-sessions";

const HOUR_MS = 60 * 60 * 1000;
/** Signed out after this long without a request. */
const IDLE_TIMEOUT_MS = 12 * HOUR_MS;
/** Signed out after this long no matter what. */
const ABSOLUTE_TIMEOUT_MS = 7 * 24 * HOUR_MS;
/** last_seen_at is written at most this often, to keep reads cheap. */
const TOUCH_INTERVAL_MS = 5 * 60 * 1000;

export interface ActiveSession {
  session: SessionRow;
  user: UserRow;
}

/** The secrets for the browser's cookies. Only their hashes are stored. */
export interface StartedSession {
  token: string;
  expiresAt: Date;
  deviceToken: string;
  device: DeviceStanding;
}

@Injectable()
export class SessionService {
  constructor(private readonly sessions: SessionsRepository) {}

  async start(
    agencyId: string,
    userId: string,
    browser: Browser,
    actor: Actor,
  ): Promise<StartedSession> {
    const token = newToken();
    const deviceToken = browser.deviceToken ?? newToken();
    const expiresAt = new Date(Date.now() + ABSOLUTE_TIMEOUT_MS);
    const device = await this.sessions.create(
      agencyId,
      {
        userId,
        tokenHash: hashToken(token),
        deviceHash: hashToken(deviceToken),
        expiresAt,
        userAgent: browser.userAgent,
      },
      actor,
    );
    return { token, expiresAt, deviceToken, device };
  }

  /**
   * The live session behind a cookie in this agency, or null. A timed-out one is refused but
   * not revoked: revoking it would also cut off the apps the person connected from it.
   */
  async resolve(agencyId: string, token: string, now = new Date()): Promise<ActiveSession | null> {
    const found = await this.sessions.findLiveByTokenHash(agencyId, hashToken(token));
    if (!found) return null;

    const { session, user } = found;
    if (user.status !== "active") {
      await this.sessions.revoke(agencyId, session.id);
      return null;
    }
    if (isExpired(session, now)) return null;
    if (now.getTime() - session.lastSeenAt.getTime() > TOUCH_INTERVAL_MS) {
      await this.sessions.touch(agencyId, session.id);
    }
    return found;
  }

  end(agencyId: string, sessionId: string, actor: Actor): Promise<void> {
    return this.sessions.revoke(agencyId, sessionId, actor);
  }
}

function isExpired(session: SessionRow, now: Date): boolean {
  const idleFor = now.getTime() - session.lastSeenAt.getTime();
  return session.expiresAt <= now || idleFor > IDLE_TIMEOUT_MS;
}
