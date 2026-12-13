import { ForbiddenException, Injectable } from "@nestjs/common";
import type { UserRow } from "../auth/sessions/sessions.repository";
import { SessionsRepository } from "../auth/sessions/sessions.repository";

/**
 * Who hears live events and browser push: staff, and a client company's
 * owner. Teammates of a client company have neither Messages nor
 * Notifications, so they are turned away.
 */
@Injectable()
export class LiveListenerPolicy {
  constructor(private readonly sessions: SessionsRepository) {}

  async allows(agencyId: string, user: UserRow): Promise<boolean> {
    return user.kind === "staff" || this.sessions.ownsCompany(agencyId, user);
  }

  async assert(agencyId: string, user: UserRow): Promise<void> {
    if (await this.allows(agencyId, user)) return;
    throw new ForbiddenException("Only your company's owner gets live updates");
  }
}
