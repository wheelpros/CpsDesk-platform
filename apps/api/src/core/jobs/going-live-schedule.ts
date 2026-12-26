import { afterCommit } from "@cpsdesk/db";
import { runDaily } from "./daily-job";
import type { DelayedJobs } from "./delayed-jobs";

const DAY_MS = 24 * 60 * 60 * 1000;
/** Two days either side, so a daily check never leaves a gap and a short outage is caught up. */
const WINDOW_MS = 2 * DAY_MS;
/** The database decides what is live, and its clock may be a little behind this one. */
const MARGIN_MS = 2_000;

export interface Waiting {
  id: string;
  goesLiveAt: Date;
}

/** One kind of thing with a date and time of its own, such as posts or phases. */
export interface GoingLiveSource {
  agencyIds(): Promise<string[]>;
  /** What goes live in this window and hasn't been announced yet; only `id` when it is given. */
  waiting(agencyId: string, from: Date, to: Date, id?: string): Promise<Waiting[]>;
  /** Tells people, once, if it is live by now: a waiting job can't be cancelled. */
  announce(agencyId: string, id: string): Promise<void>;
}

/**
 * Announces scheduled things when their time comes. A save schedules what is
 * close; a daily check schedules the rest, and whatever an outage missed.
 */
export class GoingLiveSchedule {
  constructor(
    private readonly jobs: DelayedJobs,
    private readonly queue: string,
    private readonly source: GoingLiveSource,
  ) {}

  async start(): Promise<void> {
    this.jobs.handle<{ agencyId: string; id: string }>(this.queue, ({ agencyId, id }) =>
      this.source.announce(agencyId, id),
    );
    await runDaily(this.jobs, `${this.queue}-check`, () => this.check());
  }

  async check(): Promise<void> {
    for (const agencyId of await this.source.agencyIds()) await this.schedule(agencyId);
  }

  /** Called once a save has committed. */
  async schedule(agencyId: string, id?: string): Promise<void> {
    const now = Date.now();
    const window = [new Date(now - WINDOW_MS), new Date(now + WINDOW_MS)] as const;
    const waiting = await this.source.waiting(agencyId, ...window, id);
    await afterCommit(async () => {
      for (const each of waiting) await this.scheduleOne(agencyId, each);
    });
  }

  private scheduleOne(agencyId: string, { id, goesLiveAt }: Waiting): Promise<void> {
    const at = goesLiveAt.getTime();
    const delay = Math.max(0, at - Date.now()) + MARGIN_MS;
    return this.jobs.schedule(this.queue, `${agencyId}.${id}.${at}`, { agencyId, id }, delay);
  }
}
