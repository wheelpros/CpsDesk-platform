import { Logger, type OnModuleDestroy } from "@nestjs/common";
import { Queue, Worker } from "bullmq";
import { DelayedJobs, type JobHandler } from "./delayed-jobs";

const RETRIES = { attempts: 3, backoff: { type: "exponential", delay: 30_000 } };

/** Jobs in Redis: they survive a restart, and any API node may run them. */
export class BullMqDelayedJobs extends DelayedJobs implements OnModuleDestroy {
  private readonly logger = new Logger(BullMqDelayedJobs.name);
  private readonly queues = new Map<string, Queue>();
  private readonly workers: Worker[] = [];

  constructor(private readonly url: string) {
    super();
  }

  async schedule<T extends object>(queue: string, id: string, data: T, delayMs: number) {
    // A job id is kept until the job finishes, so a second add while it waits is ignored.
    await this.queueOf(queue).add(queue, data, {
      jobId: id,
      delay: delayMs,
      removeOnComplete: true,
      // A failed job is dropped too, or its id would block the next one for this person.
      removeOnFail: true,
      ...RETRIES,
    });
  }

  handle<T>(queue: string, handler: JobHandler<T>): void {
    const worker = new Worker(queue, (job) => handler(job.data as T), {
      connection: { url: this.url },
    });
    worker.on("failed", (job, error) =>
      this.logger.warn({ err: error, queue, attempts: job?.attemptsMade }, "A job failed"),
    );
    this.workers.push(worker);
  }

  private queueOf(name: string): Queue {
    let queue = this.queues.get(name);
    if (!queue) {
      queue = new Queue(name, { connection: { url: this.url } });
      this.queues.set(name, queue);
    }
    return queue;
  }

  async onModuleDestroy(): Promise<void> {
    await Promise.all([...this.workers, ...this.queues.values()].map((each) => each.close()));
  }
}
