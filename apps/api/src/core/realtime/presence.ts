/**
 * Who has a live stream open. A person is online while at least one of their
 * streams is; connect and disconnect say when that changes.
 */
export abstract class PresenceTracker {
  /** True when this is the person's first open stream. */
  abstract connect(agencyId: string, userId: string): Promise<boolean>;
  /** True when this was their last. */
  abstract disconnect(agencyId: string, userId: string): Promise<boolean>;
  /** Keeps an open stream counted; streams call it on every heartbeat. */
  abstract refresh(agencyId: string, userId: string): Promise<void>;
  abstract onlineAmong(agencyId: string, userIds: readonly string[]): Promise<Set<string>>;
}

export const presenceKey = (agencyId: string, userId: string) => `${agencyId}:${userId}`;

export class LocalPresenceTracker extends PresenceTracker {
  private readonly open = new Map<string, number>();

  async connect(agencyId: string, userId: string): Promise<boolean> {
    const key = presenceKey(agencyId, userId);
    const count = (this.open.get(key) ?? 0) + 1;
    this.open.set(key, count);
    return count === 1;
  }

  async disconnect(agencyId: string, userId: string): Promise<boolean> {
    const key = presenceKey(agencyId, userId);
    const count = (this.open.get(key) ?? 1) - 1;
    if (count > 0) this.open.set(key, count);
    else this.open.delete(key);
    return count <= 0;
  }

  async refresh(): Promise<void> {}

  async onlineAmong(agencyId: string, userIds: readonly string[]): Promise<Set<string>> {
    return new Set(userIds.filter((id) => this.open.has(presenceKey(agencyId, id))));
  }
}
