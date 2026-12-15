import { Inject, Injectable, Logger, type MessageEvent } from "@nestjs/common";
import { Observable } from "rxjs";
import type { UserRow } from "../../core/auth/sessions/sessions.repository";
import { LiveBus } from "../../core/realtime/live-bus";
import { LiveListenerPolicy } from "../../core/realtime/live-listener";
import { PresenceTracker } from "../../core/realtime/presence";
import { ActiveStreams } from "./active-streams";
import { LIVE_STREAM_HOOKS, type LiveStreamHook } from "./live-stream-hooks";

/** Often enough that proxies keep the connection, and presence keeps counting it. */
const HEARTBEAT_MS = 25_000;

/**
 * One stream per open tab, carrying every module's live events for that
 * person. Presence is best effort: a stream that closes as the server shuts
 * down must not fail on a store that has already gone.
 */
@Injectable()
export class LiveStreamService {
  private readonly logger = new Logger(LiveStreamService.name);

  constructor(
    private readonly listeners: LiveListenerPolicy,
    private readonly bus: LiveBus,
    private readonly presence: PresenceTracker,
    private readonly streams: ActiveStreams,
    @Inject(LIVE_STREAM_HOOKS) private readonly hooks: LiveStreamHook[],
  ) {}

  async open(agencyId: string, user: UserRow): Promise<Observable<MessageEvent>> {
    await this.listeners.assert(agencyId, user);
    return new Observable<MessageEvent>((subscriber) => {
      const stop = this.bus.subscribe(agencyId, user.id, (data) => subscriber.next({ data }));
      const forget = this.streams.add(agencyId, () => subscriber.complete());
      const heartbeat = setInterval(() => {
        subscriber.next({ type: "ping", data: "" });
        this.inBackground(this.presence.refresh(agencyId, user.id));
      }, HEARTBEAT_MS);
      this.inBackground(this.connected(agencyId, user));
      return () => {
        stop();
        forget();
        clearInterval(heartbeat);
        this.inBackground(this.disconnected(agencyId, user));
      };
    });
  }

  private async connected(agencyId: string, user: UserRow): Promise<void> {
    if (!(await this.presence.connect(agencyId, user.id))) return;
    await Promise.all(this.hooks.map((hook) => hook.online(agencyId, user)));
  }

  private async disconnected(agencyId: string, user: UserRow): Promise<void> {
    if (!(await this.presence.disconnect(agencyId, user.id))) return;
    await Promise.all(this.hooks.map((hook) => hook.offline(agencyId, user)));
  }

  private inBackground(work: Promise<void>): void {
    work.catch((error: unknown) =>
      this.logger.warn({ err: error }, "Presence could not be updated"),
    );
  }
}
