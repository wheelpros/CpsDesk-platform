import { Injectable } from "@nestjs/common";
import type { ChatEvent, ChatPage } from "@cpsdesk/contracts";
import { LiveBus } from "../../../core/realtime/live-bus";
import { PresenceTracker } from "../../../core/realtime/presence";
import { canSee, otherSide, sideOf } from "../access/chat-rules";
import type { MessagingViewer } from "../access/messaging-viewer";
import { ChatsRepository, type ChatRecord } from "../chats/chats.repository";
import { ChatAudienceService } from "./chat-audience.service";
import { LastSeenRepository } from "./last-seen.repository";

type Presence = NonNullable<ChatPage["presence"]>;

/**
 * Online while a stream is open, last seen when the last one closes. Changes
 * go to the people on the other side of the person's chats.
 */
@Injectable()
export class PresenceService {
  constructor(
    private readonly tracker: PresenceTracker,
    private readonly lastSeen: LastSeenRepository,
    private readonly chats: ChatsRepository,
    private readonly audience: ChatAudienceService,
    private readonly bus: LiveBus,
  ) {}

  async connected(agencyId: string, viewer: MessagingViewer): Promise<void> {
    if (!(await this.tracker.connect(agencyId, viewer.id))) return;
    await this.announce(agencyId, viewer, { userId: viewer.id, online: true, lastSeenAt: null });
  }

  async disconnected(agencyId: string, viewer: MessagingViewer): Promise<void> {
    if (!(await this.tracker.disconnect(agencyId, viewer.id))) return;
    const at = await this.lastSeen.touch(agencyId, viewer.id);
    await this.announce(agencyId, viewer, {
      userId: viewer.id,
      online: false,
      lastSeenAt: at.toISOString(),
    });
  }

  refresh(agencyId: string, viewer: MessagingViewer): Promise<void> {
    return this.tracker.refresh(agencyId, viewer.id);
  }

  /** The person on the other side of a chat the viewer can write in; null otherwise. */
  async across(agencyId: string, record: ChatRecord, viewer: MessagingViewer) {
    const side = sideOf(record.parties, viewer);
    const recipients = side ? await this.audience.of(agencyId, record) : [];
    const other = recipients.find((r) => r.side === otherSide(side!));
    return other ? this.of(agencyId, other.viewer.id) : null;
  }

  private async of(agencyId: string, userId: string): Promise<Presence> {
    const online = (await this.tracker.onlineAmong(agencyId, [userId])).has(userId);
    const lastSeenAt = online ? null : await this.lastSeen.of(agencyId, userId);
    return { userId, online, lastSeenAt: lastSeenAt?.toISOString() ?? null };
  }

  private async announce(agencyId: string, viewer: MessagingViewer, presence: Presence) {
    const records = await this.chats.involving(agencyId, viewer);
    const audiences = await Promise.all(
      records
        .filter((record) => canSee(record.parties, viewer))
        .map((record) => this.audience.of(agencyId, record)),
    );
    const ids = new Set(audiences.flat().map((r) => r.viewer.id));
    ids.delete(viewer.id);
    const event: ChatEvent = { type: "presence", ...presence };
    await this.bus.publish(agencyId, [...ids], event);
  }
}
