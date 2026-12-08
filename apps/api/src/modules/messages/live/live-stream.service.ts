import { Injectable, Logger, type MessageEvent } from "@nestjs/common";
import { Observable } from "rxjs";
import type { UserRow } from "../../../core/auth/sessions.repository";
import { LiveBus } from "../../../core/realtime/live-bus";
import { MessagingViewerService, type MessagingViewer } from "../access/messaging-viewer";
import { ThreadContextService } from "../thread/thread-context.service";
import { MessageEventsService } from "./message-events.service";
import { PresenceService } from "./presence.service";

/** Often enough that proxies keep the connection, and presence keeps counting it. */
const HEARTBEAT_MS = 25_000;

/**
 * Opens a person's stream and keeps their presence while it lasts. Presence
 * is best effort: a stream that closes as the server shuts down must not
 * fail on a store that has already gone.
 */
@Injectable()
export class LiveStreamService {
  private readonly logger = new Logger(LiveStreamService.name);

  constructor(
    private readonly viewers: MessagingViewerService,
    private readonly bus: LiveBus,
    private readonly presence: PresenceService,
    private readonly contexts: ThreadContextService,
    private readonly events: MessageEventsService,
  ) {}

  async open(agencyId: string, user: UserRow): Promise<Observable<MessageEvent>> {
    const viewer = await this.viewers.of(agencyId, user);
    return new Observable<MessageEvent>((subscriber) => {
      const stop = this.bus.subscribe(agencyId, viewer.id, (data) => subscriber.next({ data }));
      const heartbeat = setInterval(() => {
        subscriber.next({ type: "ping", data: "" });
        this.inBackground(this.presence.refresh(agencyId, viewer));
      }, HEARTBEAT_MS);
      this.inBackground(this.presence.connected(agencyId, viewer));
      return () => this.close(agencyId, viewer, stop, heartbeat);
    });
  }

  async typing(agencyId: string, user: UserRow, chatId: string): Promise<void> {
    const { record, context } = await this.contexts.open(agencyId, user, chatId);
    if (!context.writable) return;
    await this.events.typing(agencyId, record, context.side, user.name);
  }

  private close(
    agencyId: string,
    viewer: MessagingViewer,
    stop: () => void,
    heartbeat: NodeJS.Timeout,
  ): void {
    stop();
    clearInterval(heartbeat);
    this.inBackground(this.presence.disconnected(agencyId, viewer));
  }

  private inBackground(work: Promise<void>): void {
    work.catch((error: unknown) =>
      this.logger.warn({ err: error }, "Presence could not be updated"),
    );
  }
}
