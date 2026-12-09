import { ForbiddenException, Injectable } from "@nestjs/common";
import type { UserRow } from "../../core/auth/sessions.repository";
import { LiveListenerPolicy } from "../../core/realtime/live-listener";

/** Notifications go to staff and to a client company's owner, as live updates do. */
@Injectable()
export class NotificationReaders {
  constructor(private readonly listeners: LiveListenerPolicy) {}

  allows(agencyId: string, user: UserRow): Promise<boolean> {
    return this.listeners.allows(agencyId, user);
  }

  async assert(agencyId: string, user: UserRow): Promise<void> {
    if (await this.allows(agencyId, user)) return;
    throw new ForbiddenException("Notifications go to your company's owner");
  }
}
