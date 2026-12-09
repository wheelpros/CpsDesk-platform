import { ForbiddenException, Injectable } from "@nestjs/common";
import type { UserRow } from "../auth/sessions.repository";
import { SessionsRepository } from "../auth/sessions.repository";

/**
 * Who hears live events and browser push: staff, and a client company's
 * owner. Teammates of a client company have neither Messages nor
 * Notifications, so they are turned away.
 */
@Injectable()
export class LiveListenerPolicy {
  constructor(private readonly sessions: SessionsRepository) {}

  async assert(agencyId: string, user: UserRow): Promise<void> {
    if (user.kind === "staff") return;
    if (await this.sessions.ownsCompany(agencyId, user)) return;
    throw new ForbiddenException("Only your company's owner gets live updates");
  }
}
