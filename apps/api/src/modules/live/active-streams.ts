import { Injectable, Logger, type OnModuleDestroy, type OnModuleInit } from "@nestjs/common";
import { ActiveAgenciesRepository } from "./active-agencies.repository";

const SWEEP_MS = 30_000;

/**
 * This node's open streams by agency. A stream passes the tenant check only
 * when it opens, and an agency is suspended outside the API, so a sweep closes
 * the streams of agencies that are no longer active. One query serves them all.
 */
@Injectable()
export class ActiveStreams implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(ActiveStreams.name);
  private readonly closers = new Map<string, Set<() => void>>();
  private timer?: NodeJS.Timeout;

  constructor(private readonly agencies: ActiveAgenciesRepository) {}

  onModuleInit(): void {
    this.timer = setInterval(() => {
      this.sweep().catch((error: unknown) =>
        this.logger.warn({ err: error }, "Open streams could not be checked"),
      );
    }, SWEEP_MS);
    this.timer.unref();
  }

  onModuleDestroy(): void {
    clearInterval(this.timer);
  }

  /** Returns how to forget the stream once it has closed. */
  add(agencyId: string, close: () => void): () => void {
    const open = this.closers.get(agencyId) ?? new Set();
    open.add(close);
    this.closers.set(agencyId, open);
    return () => {
      open.delete(close);
      if (open.size === 0 && this.closers.get(agencyId) === open) this.closers.delete(agencyId);
    };
  }

  async sweep(): Promise<void> {
    if (this.closers.size === 0) return;
    const active = new Set(await this.agencies.ids());
    for (const [agencyId, open] of [...this.closers]) {
      if (!active.has(agencyId)) for (const close of [...open]) close();
    }
  }
}
