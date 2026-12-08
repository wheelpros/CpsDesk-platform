import { Logger, type OnModuleDestroy } from "@nestjs/common";

export type JobHandler<T> = (data: T) => Promise<void>;

/**
 * Work to do later, once: scheduling the same id again while it waits does
 * nothing, so a burst of events becomes one job.
 */
export abstract class DelayedJobs {
  abstract schedule<T extends object>(
    queue: string,
    id: string,
    data: T,
    delayMs: number,
  ): Promise<void>;
  abstract handle<T>(queue: string, handler: JobHandler<T>): void;
}

/**
 * Timers in this process, for a single node without Redis (local runs and
 * tests). Waiting jobs are lost on restart; production uses BullMQ.
 */
export class LocalDelayedJobs extends DelayedJobs implements OnModuleDestroy {
  private readonly logger = new Logger(LocalDelayedJobs.name);
  private readonly handlers = new Map<string, JobHandler<unknown>>();
  private readonly waiting = new Map<string, NodeJS.Timeout>();

  async schedule<T extends object>(queue: string, id: string, data: T, delayMs: number) {
    const key = `${queue}/${id}`;
    if (this.waiting.has(key)) return;
    const timer = setTimeout(() => {
      this.waiting.delete(key);
      this.handlers
        .get(queue)?.(data)
        .catch((error: unknown) => this.logger.error({ err: error, queue }, "A job failed"));
    }, delayMs);
    timer.unref();
    this.waiting.set(key, timer);
  }

  handle<T>(queue: string, handler: JobHandler<T>): void {
    this.handlers.set(queue, handler as JobHandler<unknown>);
  }

  onModuleDestroy(): void {
    for (const timer of this.waiting.values()) clearTimeout(timer);
    this.waiting.clear();
  }
}
