import { createHash, randomBytes } from "node:crypto";
import { Injectable } from "@nestjs/common";
import { SessionsRepository, type SessionRow, type UserRow } from "./sessions.repository";

const HOUR_MS = 60 * 60 * 1000;
/** Signed out after this long without a request. */
const IDLE_TIMEOUT_MS = 12 * HOUR_MS;
/** Signed out after this long no matter what. */
const ABSOLUTE_TIMEOUT_MS = 7 * 24 * HOUR_MS;
/** last_seen_at is written at most this often, to keep reads cheap. */
const TOUCH_INTERVAL_MS = 5 * 60 * 1000;

const TOKEN_BYTES = 32;

export interface ActiveSession {
  session: SessionRow;
  user: UserRow;
}

export interface ClientInfo {
  userAgent: string | null;
  ipAddress: string | null;
}

const hashToken = (token: string) => createHash("sha256").update(token).digest("hex");

@Injectable()
export class SessionService {
  constructor(private readonly sessions: SessionsRepository) {}

  /** Starts a session and returns the token for the cookie. Only its hash is stored. */
  async start(
    agencyId: string,
    userId: string,
    client: ClientInfo,
  ): Promise<{ token: string; expiresAt: Date }> {
    const token = randomBytes(TOKEN_BYTES).toString("base64url");
    const expiresAt = new Date(Date.now() + ABSOLUTE_TIMEOUT_MS);
    await this.sessions.create(agencyId, {
      userId,
      tokenHash: hashToken(token),
      expiresAt,
      ...client,
    });
    return { token, expiresAt };
  }

  /** The live session behind a cookie in this agency, or null. Expired ones are revoked on sight. */
  async resolve(agencyId: string, token: string, now = new Date()): Promise<ActiveSession | null> {
    const found = await this.sessions.findLiveByTokenHash(agencyId, hashToken(token));
    if (!found) return null;

    const { session, user } = found;
    if (user.status !== "active" || isExpired(session, now)) {
      await this.sessions.revoke(agencyId, session.id);
      return null;
    }
    if (now.getTime() - session.lastSeenAt.getTime() > TOUCH_INTERVAL_MS) {
      await this.sessions.touch(agencyId, session.id);
    }
    return found;
  }

  end(agencyId: string, sessionId: string): Promise<void> {
    return this.sessions.revoke(agencyId, sessionId);
  }

  endAllFor(agencyId: string, userId: string, keepSessionId?: string): Promise<void> {
    return this.sessions.revokeAllForUser(agencyId, userId, keepSessionId);
  }
}

function isExpired(session: SessionRow, now: Date): boolean {
  const idleFor = now.getTime() - session.lastSeenAt.getTime();
  return session.expiresAt <= now || idleFor > IDLE_TIMEOUT_MS;
}
