export type LiveListener = (data: string) => void;

/**
 * Sends events to the open streams of particular people, on whichever API
 * node holds them. Payloads are JSON; each listener gets the serialised text.
 */
export abstract class LiveBus {
  abstract publish(agencyId: string, userIds: readonly string[], payload: unknown): Promise<void>;
  abstract subscribe(agencyId: string, userId: string, listener: LiveListener): () => void;
}

/** This node's open streams, by person. */
export class LocalLiveHub {
  private readonly listeners = new Map<string, Set<LiveListener>>();

  add(agencyId: string, userId: string, listener: LiveListener): () => void {
    const key = keyOf(agencyId, userId);
    const set = this.listeners.get(key) ?? new Set();
    set.add(listener);
    this.listeners.set(key, set);
    return () => {
      set.delete(listener);
      if (set.size === 0) this.listeners.delete(key);
    };
  }

  deliver(agencyId: string, userIds: readonly string[], data: string): void {
    for (const userId of userIds) {
      for (const listener of this.listeners.get(keyOf(agencyId, userId)) ?? []) listener(data);
    }
  }
}

const keyOf = (agencyId: string, userId: string) => `${agencyId}:${userId}`;

/** One API node: events never leave the process. For development and tests. */
export class LocalLiveBus extends LiveBus {
  private readonly hub = new LocalLiveHub();

  async publish(agencyId: string, userIds: readonly string[], payload: unknown): Promise<void> {
    this.hub.deliver(agencyId, userIds, JSON.stringify(payload));
  }

  subscribe(agencyId: string, userId: string, listener: LiveListener): () => void {
    return this.hub.add(agencyId, userId, listener);
  }
}
