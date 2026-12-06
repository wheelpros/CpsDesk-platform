import { Logger, type OnModuleDestroy } from "@nestjs/common";
import { Redis } from "ioredis";
import { closeRedis } from "./close-redis";
import { LiveBus, LocalLiveHub, type LiveListener } from "./live-bus";

const CHANNEL = "cpsdesk:live";

interface Envelope {
  agencyId: string;
  userIds: readonly string[];
  data: string;
}

/** Every node subscribes to one channel and hands each event to its own open streams. */
export class RedisLiveBus extends LiveBus implements OnModuleDestroy {
  private readonly hub = new LocalLiveHub();
  private readonly publisher: Redis;
  private readonly subscriber: Redis;

  constructor(url: string) {
    super();
    this.publisher = new Redis(url, { maxRetriesPerRequest: 1 });
    this.subscriber = new Redis(url);
    const logger = new Logger(RedisLiveBus.name);
    const warn = (error: unknown) => logger.warn({ err: error }, "Live events lost Redis");
    this.subscriber.subscribe(CHANNEL).catch(warn);
    this.subscriber.on("error", warn);
    this.publisher.on("error", warn);
    this.subscriber.on("message", (_channel, raw: string) => {
      const envelope = JSON.parse(raw) as Envelope;
      this.hub.deliver(envelope.agencyId, envelope.userIds, envelope.data);
    });
  }

  async publish(agencyId: string, userIds: readonly string[], payload: unknown): Promise<void> {
    if (userIds.length === 0) return;
    const envelope: Envelope = { agencyId, userIds, data: JSON.stringify(payload) };
    await this.publisher.publish(CHANNEL, JSON.stringify(envelope));
  }

  subscribe(agencyId: string, userId: string, listener: LiveListener): () => void {
    return this.hub.add(agencyId, userId, listener);
  }

  async onModuleDestroy(): Promise<void> {
    await Promise.all([closeRedis(this.publisher), closeRedis(this.subscriber)]);
  }
}
